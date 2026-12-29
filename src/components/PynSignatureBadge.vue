<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { computed, nextTick, onBeforeUnmount, ref, useId, watch } from 'vue'
import styles from '../styles/PynSignatureBadge.module.scss'
import { unverifiedReason } from '../state/signature.state'
import type { SignatureVerification } from '../types/signature.types'

const props = defineProps<{ verification?: SignatureVerification | null }>()

const id = useId()
const open = ref(false)
const root = ref<HTMLElement | null>(null)
const trigger = ref<HTMLButtonElement | null>(null)
const panel = ref<HTMLElement | null>(null)
const place = ref({ top: 0, left: 0 })

const state = computed(() => {
  const s = props.verification?.state
  return s === 'verified' || s === 'unverified' ? s : null
})
const label = computed(() => (state.value === 'verified' ? 'Verified' : 'Unverified'))

// Fixed, so table cells and clipped rows do not cut the popover off.
async function show() {
  const r = trigger.value!.getBoundingClientRect()
  place.value = { top: r.bottom + 4, left: r.left }
  open.value = true
  await nextTick()
  const w = panel.value?.offsetWidth ?? 0
  const max = window.innerWidth - w - 8
  if (place.value.left > max) place.value = { ...place.value, left: Math.max(8, max) }
  panel.value?.focus()
}
function close(refocus: boolean) {
  open.value = false
  if (refocus) trigger.value?.focus()
}

const away = (e: Event) => {
  if (root.value && !root.value.contains(e.target as Node)) close(false)
}
const escape = (e: KeyboardEvent) => {
  if (e.key === 'Escape' && !e.defaultPrevented) close(true)
}
function escapeInside(e: KeyboardEvent) {
  if (!open.value) return
  e.stopPropagation()
  e.preventDefault()
  close(true)
}
const scrolled = () => close(false)
const leave = (e: FocusEvent) => {
  const next = e.relatedTarget as Node | null
  if (next && root.value && !root.value.contains(next)) close(false)
}
const stop = () => {
  document.removeEventListener('click', away)
  document.removeEventListener('keydown', escape)
  window.removeEventListener('scroll', scrolled, true)
  window.removeEventListener('resize', scrolled)
}
watch(open, (o) => {
  if (!o) return stop()
  document.addEventListener('click', away)
  document.addEventListener('keydown', escape)
  window.addEventListener('scroll', scrolled, true)
  window.addEventListener('resize', scrolled)
})
onBeforeUnmount(stop)
</script>

<template>
  <!-- eslint-disable-next-line vuejs-accessibility/no-static-element-interactions -- delegated Escape, so an enclosing dialog stays open -->
  <span v-if="state" ref="root" :class="styles.wrap" @focusout="leave" @keydown.esc="escapeInside">
    <button
      ref="trigger"
      type="button"
      :class="[styles.badge, styles[state]]"
      :data-signature="state"
      aria-haspopup="dialog"
      :aria-expanded="open"
      :aria-controls="open ? `${id}-panel` : undefined"
      :aria-label="`${label} signature, show details`"
      @click="open ? close(false) : show()"
    >
      {{ label }}
    </button>
    <div
      v-if="open"
      :id="`${id}-panel`"
      ref="panel"
      :class="styles.panel"
      :style="{ top: `${place.top}px`, left: `${place.left}px` }"
      role="dialog"
      :aria-labelledby="`${id}-title`"
      tabindex="-1"
    >
      <p :id="`${id}-title`" :class="styles.title">
        {{ state === 'verified' ? 'Verified signature' : 'Unverified signature' }}
      </p>
      <p :class="styles.text">
        <template v-if="state === 'verified'"
          >This commit was signed with a key registered to
          <strong>{{ verification?.signer ?? 'an account on this server' }}</strong>.</template
        >
        <template v-else>{{ unverifiedReason(verification?.reason) }}</template>
      </p>
      <dl v-if="verification?.key_fingerprint" :class="styles.facts">
        <dt>Key fingerprint</dt>
        <dd>
          <code :class="styles.key">{{ verification.key_fingerprint }}</code>
        </dd>
      </dl>
    </div>
  </span>
</template>

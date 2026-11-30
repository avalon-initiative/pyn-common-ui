<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import styles from '../styles/PynTooltip.module.scss'

// The tip is visual only: the focusable trigger carries the same text as its accessible name.
defineProps<{ text: string }>()

const wrap = ref<HTMLElement>()
const pos = ref<{ top: string; left: string }>()

function show() {
  const r = wrap.value?.getBoundingClientRect()
  if (!r) return
  pos.value = { top: `${r.top}px`, left: `${r.left + r.width / 2}px` }
  addEventListener('scroll', hide, { capture: true, passive: true })
  addEventListener('keydown', esc)
}

function hide() {
  pos.value = undefined
  removeEventListener('scroll', hide, { capture: true })
  removeEventListener('keydown', esc)
}

function esc(e: KeyboardEvent) {
  if (e.key === 'Escape') hide()
}

// Listeners observe the trigger inside; the wrapper itself is not interactive.
const events = { mouseenter: show, mouseleave: hide, focusin: show, focusout: hide }
onMounted(() => {
  for (const [name, fn] of Object.entries(events)) wrap.value?.addEventListener(name, fn)
})
onBeforeUnmount(() => {
  for (const [name, fn] of Object.entries(events)) wrap.value?.removeEventListener(name, fn)
  hide()
})
</script>

<template>
  <span ref="wrap" :class="styles.wrap">
    <slot />
    <span v-if="pos" :class="styles.tip" :style="pos" aria-hidden="true" data-tooltip>{{
      text
    }}</span>
  </span>
</template>

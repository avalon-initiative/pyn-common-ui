<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { nextTick, onBeforeUnmount, ref, useId, watch } from 'vue'
import PynIcon from './PynIcon.vue'
import styles from '../styles/PynDrawer.module.scss'
import { trapTarget } from '../state/drawer.state'

const props = withDefaults(
  defineProps<{
    open: boolean
    title: string
    width?: string
    side?: 'start' | 'end'
    /** Content fills the panel edge to edge, and a phone keeps a strip of the page in view. */
    flush?: boolean
  }>(),
  { width: '32rem', side: 'end' },
)
const emit = defineEmits<{ close: [] }>()

const titleId = useId()
const panel = ref<HTMLElement>()
let opener: HTMLElement | null = null
let previousOverflow: string | null = null

function lockScroll() {
  if (previousOverflow !== null) return
  previousOverflow = document.body.style.overflow
  document.body.style.overflow = 'hidden'
}

function unlockScroll() {
  if (previousOverflow === null) return
  document.body.style.overflow = previousOverflow
  previousOverflow = null
}

watch(
  () => props.open,
  async (open) => {
    if (open) {
      opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
      lockScroll()
      await nextTick()
      panel.value?.focus()
    } else {
      unlockScroll()
      const target = opener
      opener = null
      await nextTick()
      target?.focus()
    }
  },
  { immediate: true },
)

onBeforeUnmount(unlockScroll)

function onKeydown(e: KeyboardEvent) {
  // A menu or field inside that used the key keeps the drawer open.
  if (e.key === 'Escape' && !e.defaultPrevented) {
    e.stopPropagation()
    emit('close')
  } else if (e.key === 'Tab' && panel.value) {
    const next = trapTarget(panel.value, document.activeElement, e.shiftKey)
    if (next) {
      e.preventDefault()
      next.focus()
    }
  }
}
</script>

<template>
  <Transition
    :enter-active-class="styles.active"
    :leave-active-class="styles.active"
    :enter-from-class="styles.hidden"
    :leave-to-class="styles.hidden"
  >
    <!-- eslint-disable-next-line vuejs-accessibility/no-static-element-interactions -- delegated Escape and Tab handling for the focus trap -->
    <div
      v-if="open"
      :class="[styles.root, side === 'start' && styles.start, flush && styles.flush]"
      @keydown="onKeydown"
    >
      <!-- eslint-disable-next-line vuejs-accessibility/click-events-have-key-events, vuejs-accessibility/no-static-element-interactions -- pointer-only close; Escape closes it from the keyboard -->
      <div :class="styles.backdrop" data-test="backdrop" @click="emit('close')" />
      <aside
        ref="panel"
        :class="styles.panel"
        :style="{ '--pyn-drawer-width': width }"
        role="dialog"
        aria-modal="true"
        :aria-labelledby="titleId"
        tabindex="-1"
      >
        <header :class="styles.header">
          <h2 :id="titleId" :class="styles.title">{{ title }}</h2>
          <button type="button" :class="styles.close" aria-label="Close" @click="emit('close')">
            <PynIcon name="close" />
          </button>
        </header>
        <div :class="styles.body"><slot /></div>
        <footer v-if="$slots.footer" :class="styles.footer"><slot name="footer" /></footer>
      </aside>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import PynIcon from './PynIcon.vue'
import styles from '../styles/PynTopBarWarning.module.scss'
import type { TopBarWarning } from '../types/top-bar.types'

const props = defineProps<{ warning: TopBarWarning }>()

// The button's name holds the whole message, so the visible tip is hidden from assistive technology.
const name = computed(() => [props.warning.title, props.warning.body].filter(Boolean).join('. '))
const open = ref(false)
const root = ref<HTMLElement | null>(null)
const show = () => (open.value = true)
const hide = () => (open.value = false)

const away = (e: Event) => {
  if (!root.value?.contains(e.target as Node)) hide()
}
const escape = (e: KeyboardEvent) => {
  if (e.key === 'Escape') hide()
}
const stop = () => {
  document.removeEventListener('pointerdown', away)
  document.removeEventListener('keydown', escape)
}
watch(open, (o) => {
  if (!o) return stop()
  document.addEventListener('pointerdown', away)
  document.addEventListener('keydown', escape)
})
onBeforeUnmount(stop)
</script>

<template>
  <!-- eslint-disable-next-line vuejs-accessibility/no-static-element-interactions, vuejs-accessibility/mouse-events-have-key-events -- keeps the tip open while the pointer is over it; the button handles keyboard and touch -->
  <span ref="root" :class="styles.warning" @mouseenter="show" @mouseleave="hide">
    <button
      type="button"
      :class="styles.trigger"
      :aria-label="name"
      data-warning
      @focus="show"
      @blur="hide"
      @click="show"
    >
      <PynIcon name="alert" />
    </button>
    <span v-if="open" :class="styles.anchor" aria-hidden="true" data-warning-tip>
      <span :class="styles.tip">
        <strong :class="styles.title">{{ warning.title }}</strong>
        <span v-if="warning.body">{{ warning.body }}</span>
      </span>
    </span>
  </span>
</template>

<script setup lang="ts">
import { computed, useAttrs, useSlots } from 'vue'
import styles from '../styles/PynSwitch.module.scss'

defineOptions({ inheritAttrs: false })
const props = defineProps<{
  /** Visible label; the default slot replaces it. Without either, name the switch with `aria-label` or a `<label for>`. */
  label?: string
  disabled?: boolean
}>()
const model = defineModel<boolean>({ default: false })
const slots = useSlots()
const labelled = computed(() => Boolean(props.label || slots.default))
// `class` and `style` dress the wrapper; every other attribute (id, data-*, aria-*) lands on the input.
const attrs = useAttrs()
const inputAttrs = () =>
  Object.fromEntries(Object.entries(attrs).filter(([k]) => k !== 'class' && k !== 'style'))

// Native checkboxes toggle on Space only; switches also take Enter.
function onEnter() {
  if (!props.disabled) model.value = !model.value
}
</script>

<template>
  <component
    :is="labelled ? 'label' : 'span'"
    :class="[styles.root, disabled && styles.disabled, attrs.class]"
    :style="attrs.style"
  >
    <!-- eslint-disable-next-line vuejs-accessibility/form-control-has-label -- wrapped in a label, or named by the aria-label the caller passes through -->
    <input
      v-bind="inputAttrs()"
      v-model="model"
      type="checkbox"
      role="switch"
      :aria-checked="model"
      :class="styles.switch"
      :disabled="disabled"
      @keydown.enter.prevent="onEnter"
    />
    <span v-if="labelled" :class="styles.label"
      ><slot>{{ label }}</slot></span
    >
  </component>
</template>

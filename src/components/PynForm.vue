<script setup lang="ts">
import PynButton from './PynButton.vue'
import styles from '../styles/PynForm.module.scss'
import type { PynButtonSize } from '../types/PynButton.types'

withDefaults(
  defineProps<{
    /** Label of the submit button; omit it to supply buttons through the `actions` slot. */
    submitLabel?: string
    submitSize?: PynButtonSize
    /** Disables the submit button and marks the form busy. */
    busy?: boolean
    /** A form-level message above the submit row, announced when it appears. */
    error?: string
    /** Muted text at the end of the submit row. */
    note?: string
  }>(),
  { submitSize: 'md' },
)
const emit = defineEmits<{ submit: [] }>()
</script>

<template>
  <form :class="styles.form" :aria-busy="busy || undefined" @submit.prevent="emit('submit')">
    <div :class="styles.fields"><slot /></div>
    <p v-if="error" :class="styles.error" role="alert">{{ error }}</p>
    <div v-if="submitLabel || $slots.actions || note || $slots.note" :class="styles.actions">
      <PynButton
        v-if="submitLabel"
        type="submit"
        :label="submitLabel"
        :size="submitSize"
        :disabled="busy"
      />
      <slot name="actions" />
      <p v-if="note || $slots.note" :class="styles.note">
        <slot name="note">{{ note }}</slot>
      </p>
    </div>
  </form>
</template>

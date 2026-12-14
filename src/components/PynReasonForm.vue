<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { onMounted, ref } from 'vue'
import styles from '../styles/PynReasonForm.module.scss'

withDefaults(
  defineProps<{
    /** Accessible name of the reason field, e.g. "Reason for unlocking a.umap". */
    label: string
    confirmLabel?: string
    busy?: boolean
  }>(),
  { confirmLabel: 'Force unlock' },
)
const emit = defineEmits<{ confirm: [reason: string]; cancel: [] }>()

const reason = ref('')
const input = ref<HTMLInputElement>()
onMounted(() => input.value?.focus())

function submit() {
  const text = reason.value.trim()
  if (!text) return
  emit('confirm', text)
  reason.value = ''
}
</script>

<template>
  <form :class="styles.form" data-reason-form @submit.prevent="submit">
    <input
      ref="input"
      v-model="reason"
      :class="styles.input"
      :aria-label="label"
      placeholder="Reason"
      required
    />
    <button type="submit" :class="styles.danger" :disabled="busy">{{ confirmLabel }}</button>
    <button type="button" :class="styles.quiet" @click="emit('cancel')">Cancel</button>
  </form>
</template>

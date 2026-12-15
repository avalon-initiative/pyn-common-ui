<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { computed, ref, inject } from 'vue'
import styles from '../styles/PynRepoDelete.module.scss'
import { DANGER_ZONE } from '../state/settings-section.state'

const props = defineProps<{
  slug: string
  busy?: boolean
  /** Disables the confirmation and the delete action. */
  readonly?: boolean
  error?: string
}>()
const bare = inject(DANGER_ZONE, undefined)
const emit = defineEmits<{ remove: [] }>()

const typed = ref('')
const matches = computed(() => typed.value === props.slug)
</script>

<template>
  <form
    :class="styles.form"
    :data-bare="bare || undefined"
    @submit.prevent="matches && !props.readonly && emit('remove')"
  >
    <h3 :class="styles.heading">Delete This Repository</h3>
    <p :class="styles.note">
      This removes its files, history, locks, members and invitations. The audit log is kept. Type
      <code>{{ slug }}</code> to confirm.
    </p>
    <input
      v-model="typed"
      :class="styles.input"
      :aria-label="`Type ${slug} to confirm`"
      :disabled="readonly"
    />
    <p v-if="error" :class="styles.error" role="alert">{{ error }}</p>
    <button type="submit" :class="styles.danger" :disabled="busy || readonly || !matches">
      Delete repository
    </button>
  </form>
</template>

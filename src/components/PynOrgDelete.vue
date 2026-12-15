<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { computed, ref, inject } from 'vue'
import styles from '../styles/PynOrgDelete.module.scss'
import { DANGER_ZONE } from '../state/settings-section.state'

const props = defineProps<{
  name: string
  busy?: boolean
  /** Disables the confirmation and the delete action. */
  readonly?: boolean
  error?: string
}>()
const bare = inject(DANGER_ZONE, undefined)
const emit = defineEmits<{ remove: [] }>()

const typed = ref('')
const matches = computed(() => typed.value === props.name)
</script>

<template>
  <form
    :class="styles.form"
    :data-bare="bare || undefined"
    @submit.prevent="matches && !props.readonly && emit('remove')"
  >
    <h3 :class="styles.heading">Delete This Organization</h3>
    <p :class="styles.note">
      It must own no repositories; delete them first. Its members lose their membership and the
      audit log is kept. Type <code>{{ name }}</code> to confirm.
    </p>
    <input
      v-model="typed"
      :class="styles.input"
      :aria-label="`Type ${name} to confirm`"
      :disabled="readonly"
    />
    <p v-if="error" :class="styles.error" role="alert">{{ error }}</p>
    <button type="submit" :class="styles.danger" :disabled="busy || readonly || !matches">
      Delete organization
    </button>
  </form>
</template>

<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { computed, ref, inject } from 'vue'
import styles from '../styles/PynTeamDelete.module.scss'
import { DANGER_ZONE } from '../state/settings-section.state'

const props = defineProps<{ slug: string; busy?: boolean; error?: string }>()
const bare = inject(DANGER_ZONE, undefined)
const emit = defineEmits<{ remove: [] }>()

const typed = ref('')
const matches = computed(() => typed.value === props.slug)
</script>

<template>
  <form
    :class="styles.form"
    :data-bare="bare || undefined"
    @submit.prevent="matches && emit('remove')"
  >
    <h3 :class="styles.heading">Delete This Team</h3>
    <p :class="styles.note">
      Its members lose the access it gave them and its roles on repositories are removed. Type
      <code>{{ slug }}</code> to confirm.
    </p>
    <input v-model="typed" :class="styles.input" :aria-label="`Type ${slug} to confirm`" />
    <p v-if="error" :class="styles.error" role="alert">{{ error }}</p>
    <button type="submit" :class="styles.danger" :disabled="busy || !matches">Delete team</button>
  </form>
</template>

<script setup lang="ts">
import { computed, ref, inject } from 'vue'
import styles from '../styles/PynTeamDelete.module.scss'
import { useT } from '../state/i18n.state'
import { DANGER_ZONE } from '../state/settings-section.state'

const props = defineProps<{ slug: string; busy?: boolean; error?: string }>()
const bare = inject(DANGER_ZONE, undefined)
const emit = defineEmits<{ remove: [] }>()

const { t } = useT()
const typed = ref('')
const matches = computed(() => typed.value === props.slug)
</script>

<template>
  <form
    :class="styles.form"
    :data-bare="bare || undefined"
    @submit.prevent="matches && emit('remove')"
  >
    <h3 :class="styles.heading">{{ t('teamDelete.heading') }}</h3>
    <p :class="styles.note">
      {{ t('teamDelete.note') }}
      <code>{{ slug }}</code> {{ t('teamDelete.toConfirm') }}
    </p>
    <input
      v-model="typed"
      :class="styles.input"
      :aria-label="t('teamDelete.inputLabel', { slug })"
    />
    <p v-if="error" :class="styles.error" role="alert">{{ error }}</p>
    <button type="submit" :class="styles.danger" :disabled="busy || !matches">
      {{ t('teamDelete.delete') }}
    </button>
  </form>
</template>

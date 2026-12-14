<script setup lang="ts">
import styles from '../styles/PynAccountPendingDeletion.module.scss'
import I18nT from './PynI18nT.vue'
import { useT } from '../state/i18n.state'
import { formatDateTime } from '../utils/datetime'

defineProps<{
  /** When the account is deleted unless restored (ISO timestamp). */
  deadline: string
  user?: string
  busy?: boolean
  error?: string
}>()
const emit = defineEmits<{ restore: [] }>()
const { t } = useT()
</script>

<template>
  <section :class="styles.card">
    <h2 :class="styles.title">{{ t('accountPendingDeletion.title') }}</h2>
    <p :class="styles.text">
      <I18nT v-if="user" keypath="accountPendingDeletion.account">
        <template #user>
          <strong>{{ user }}</strong>
        </template>
      </I18nT>
      {{ t('accountPendingDeletion.deadline', { date: formatDateTime(deadline) }) }}
    </p>
    <p v-if="error" :class="styles.error" role="alert">{{ error }}</p>
    <button type="button" :class="styles.restore" :disabled="busy" @click="emit('restore')">
      {{ t('accountPendingDeletion.restore') }}
    </button>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import styles from '../styles/PynAccountNotice.module.scss'
import { accountNoticeText, accountNoticeTitle } from '../state/account.state'
import { useT } from '../state/i18n.state'
import type { BlockedStatus } from '../types/auth.types'
import I18nT from './PynI18nT.vue'
import PynIcon from './PynIcon.vue'
import PynResendForm from './PynResendForm.vue'

const props = defineProps<{
  status: BlockedStatus
  emailVerification?: boolean
  /** Replaces the default note shown when the server sends no confirmation email. */
  noEmailNote?: string
  user?: string
  busy?: boolean
  sent?: boolean
  error?: string
}>()
const emit = defineEmits<{ resend: [string]; back: [] }>()
const { t } = useT()
const showNote = computed(
  () => props.emailVerification === false && props.status !== 'account_disabled',
)
const text = computed(() =>
  props.status === 'pending_verification' && props.emailVerification === false
    ? t('accountNotice.notActive')
    : accountNoticeText(props.status, t),
)
</script>

<template>
  <section :class="[styles.card, status === 'account_disabled' && styles.disabled]">
    <PynIcon :name="status === 'account_disabled' ? 'stop' : 'alert'" :class="styles.icon" />
    <h2 :class="styles.title">{{ accountNoticeTitle(status, t) }}</h2>
    <p :class="styles.text">
      <I18nT v-if="user" keypath="accountNotice.account">
        <template #user
          ><strong>{{ user }}</strong></template
        >
      </I18nT>
      {{ text }}
    </p>
    <p v-if="status === 'pending_verification' && emailVerification" :class="styles.text">
      {{ t('accountNotice.guidance') }}
    </p>
    <p v-if="showNote" :class="styles.text" data-no-email>
      {{ noEmailNote ?? t('signIn.email.noMailNote') }}
    </p>
    <PynResendForm
      v-if="status === 'pending_verification'"
      :busy="busy"
      :sent="sent"
      :error="error"
      @resend="(email) => emit('resend', email)"
    />
    <button type="button" :class="styles.link" @click="emit('back')">
      {{ t('accountNotice.back') }}
    </button>
  </section>
</template>

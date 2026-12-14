<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { computed, useId } from 'vue'
import PynButton from './PynButton.vue'
import styles from '../styles/PynEmailStatus.module.scss'
import {
  MAILER_LABELS,
  MAILER_SENTENCES,
  verificationSentence,
} from '../state/server-invitation.state'
import { formatAgo } from '../utils/ago'
import type {
  EmailCheck,
  EmailFailure,
  EmailTestResult,
  MailerKind,
} from '../types/server-invitation.types'

const props = defineProps<{
  mailer: MailerKind
  verification: boolean
  /** Delivery rows show only when given; null reads "not checked" or "none". */
  lastCheck?: EmailCheck | null
  lastFailure?: EmailFailure | null
  lastSentAt?: string | null
  /** Adds the "Send a test email" row; the app sends it on `test`. */
  canTest?: boolean
  testing?: boolean
  testResult?: EmailTestResult | null
  now?: Date
}>()
const emit = defineEmits<{ test: [] }>()

const id = useId()
const ago = (iso: string) => formatAgo(iso, props.now ?? new Date())
const check = computed(() => {
  const c = props.lastCheck
  if (!c) return { value: 'Not checked yet', detail: 'The check runs when the server starts.' }
  return c.error
    ? { value: `Failed ${ago(c.at)}`, detail: c.error, failed: true }
    : { value: `Passed ${ago(c.at)}`, detail: 'Connected and signed in without sending.' }
})
</script>

<template>
  <section :class="styles.panel" :aria-labelledby="`${id}-title`">
    <h3 :id="`${id}-title`" :class="styles.title">Email</h3>
    <dl :class="styles.facts">
      <dt>Mailer</dt>
      <dd>
        <strong>{{ MAILER_LABELS[mailer] ?? mailer }}</strong>
        <span :class="styles.meta">{{ MAILER_SENTENCES[mailer] }}</span>
      </dd>
      <dt>Address verification</dt>
      <dd>
        <strong>{{ verification ? 'On' : 'Off' }}</strong>
        <span :class="styles.meta">{{ verificationSentence(verification) }}</span>
      </dd>
      <template v-if="lastCheck !== undefined">
        <dt>Connection check</dt>
        <dd data-check>
          <strong :class="check.failed && styles.failed">{{ check.value }}</strong>
          <span :class="styles.meta">{{ check.detail }}</span>
        </dd>
      </template>
      <template v-if="lastFailure !== undefined">
        <dt>Last failure</dt>
        <dd data-failure>
          <template v-if="lastFailure">
            <strong :class="styles.failed">{{ ago(lastFailure.at) }}</strong>
            <span :class="styles.meta">{{ lastFailure.error }}</span>
          </template>
          <template v-else>
            <strong>None</strong>
            <span :class="styles.meta">No send has failed since the server started.</span>
          </template>
        </dd>
      </template>
      <template v-if="lastSentAt !== undefined">
        <dt>Last sent</dt>
        <dd data-sent>
          <strong>{{ lastSentAt ? ago(lastSentAt) : 'Nothing yet' }}</strong>
          <span v-if="!lastSentAt" :class="styles.meta"
            >Nothing sent since the server started.</span
          >
        </dd>
      </template>
      <template v-if="canTest">
        <dt>Test email</dt>
        <dd>
          <span :class="styles.test">
            <PynButton
              label="Send a test email"
              variant="secondary"
              :disabled="testing"
              data-test-email
              @click="emit('test')"
            />
            <span role="status" :class="styles.result" data-test-result>
              <template v-if="testing">Sending…</template>
              <span v-else-if="testResult?.delivered" :class="styles.passed"
                >Accepted for delivery.</span
              >
              <span v-else-if="testResult" :class="styles.failed"
                >Not sent{{ testResult.error ? `: ${testResult.error}` : '.' }}</span
              >
            </span>
          </span>
          <span :class="styles.meta">Sends a message to your primary verified address.</span>
        </dd>
      </template>
    </dl>
  </section>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, useId, watch } from 'vue'
import styles from '../styles/PynDeviceApproval.module.scss'
import PynIcon from './PynIcon.vue'
import PynLogo from './PynLogo.vue'
import {
  deviceCodeStrays,
  formatExpiresIn,
  isDeviceCode,
  normalizeDeviceCode,
} from '../state/device-code.state'
import type { DeviceApprovalResult, DeviceRequest } from '../types/device.types'

const props = withDefaults(
  defineProps<{
    /** The request found for the typed code; unset shows the code field. */
    request?: DeviceRequest | null
    /** How the request ended; shown in place of everything else. */
    result?: DeviceApprovalResult | null
    /** The viewer's own IP address; a different request IP adds a warning. */
    viewerIp?: string
    now?: Date
    busy?: boolean
    error?: string
    /** Level of the page title; the component is the whole page, so it defaults to 1. */
    headingLevel?: 1 | 2 | 3 | 4 | 5 | 6
  }>(),
  { request: null, result: null, viewerIp: undefined, now: undefined, headingLevel: 1 },
)
const emit = defineEmits<{ submit: [code: string]; approve: []; deny: []; restart: [] }>()

const errorId = useId()
const strayId = useId()
const view = computed(() => (props.result ? 'result' : props.request ? 'request' : 'code'))

const code = ref('')
const incomplete = ref(false)
const strays = computed(() => deviceCodeStrays(code.value))
const codeMessage = computed(() => {
  if (strays.value.length)
    return `Codes have no vowels, Y or digits: remove ${strays.value.join(', ')}.`
  return incomplete.value ? 'Enter all 8 letters of the code.' : ''
})
const describedBy = computed(
  () =>
    [props.error ? errorId : '', codeMessage.value ? strayId : ''].filter(Boolean).join(' ') ||
    undefined,
)

// Keeps the caret after the same letter when the dash is added or removed.
function onInput(event: Event) {
  const el = event.target as HTMLInputElement
  const before = el.value.slice(0, el.selectionStart ?? el.value.length)
  const kept = normalizeDeviceCode(before).replace('-', '').length
  code.value = normalizeDeviceCode(el.value)
  el.value = code.value
  incomplete.value = false
  const caret = kept > 4 || (kept === 4 && code.value.length > 4) ? kept + 1 : kept
  el.setSelectionRange?.(caret, caret)
}

function submit() {
  if (strays.value.length) return
  if (!isDeviceCode(code.value)) {
    incomplete.value = true
    return
  }
  emit('submit', code.value)
}

const pressed = ref<'approve' | 'deny' | null>(null)
function decide(choice: 'approve' | 'deny') {
  pressed.value = choice
  if (choice === 'approve') emit('approve')
  else emit('deny')
}

const expiresIn = computed(() =>
  props.request ? formatExpiresIn(props.request.expires_at, props.now ?? new Date()) : null,
)
const ipMismatch = computed(
  () =>
    !!props.request &&
    !!props.viewerIp &&
    props.request.ip.trim().toLowerCase() !== props.viewerIp.trim().toLowerCase(),
)

const TITLES: Record<DeviceApprovalResult | 'code' | 'request', string> = {
  code: 'Connect a device',
  request: 'Approve this sign-in?',
  approved: 'Device connected',
  denied: 'Sign-in denied',
  expired: 'Request expired',
}
const title = computed(() => TITLES[props.result ?? (props.request ? 'request' : 'code')])

const heading = ref<HTMLElement>()
watch(view, async (v) => {
  pressed.value = null
  if (v === 'code') code.value = ''
  await nextTick()
  heading.value?.focus()
})
</script>

<template>
  <div :class="styles.page" :data-view="view">
    <div :class="styles.logo" data-logo>
      <slot name="logo"><PynLogo variant="full" decorative :size="40" /></slot>
    </div>
    <component :is="`h${headingLevel}`" ref="heading" :class="styles.title" tabindex="-1">{{
      title
    }}</component>

    <p v-if="error && view !== 'result'" :id="errorId" :class="styles.error" role="alert">
      {{ error }}
    </p>

    <form v-if="view === 'code'" :class="styles.card" novalidate @submit.prevent="submit">
      <label :class="styles.field"
        >Device code
        <input
          :value="code"
          :class="[styles.input, styles.code]"
          name="user_code"
          autocomplete="one-time-code"
          autocapitalize="characters"
          spellcheck="false"
          placeholder="XXXX-XXXX"
          required
          :disabled="busy"
          :aria-invalid="error || codeMessage ? 'true' : undefined"
          :aria-describedby="describedBy"
          @input="onInput"
        />
        <span v-if="codeMessage" :id="strayId" :class="styles.message" data-code-message>{{
          codeMessage
        }}</span>
      </label>
      <p :class="styles.note">Enter the code shown in the terminal of the device signing in.</p>
      <button type="submit" :class="styles.primary" :disabled="busy">
        {{ busy ? 'Checking…' : 'Continue' }}
      </button>
    </form>

    <div v-else-if="view === 'request' && request" :class="styles.card">
      <p :class="styles.note">Check that this code matches the one in the terminal.</p>
      <p :class="styles.userCode" data-user-code>{{ request.user_code }}</p>
      <dl :class="styles.details">
        <div :class="styles.row">
          <dt>Client</dt>
          <dd data-client>{{ request.client }}</dd>
        </div>
        <div :class="styles.row">
          <dt>Device name</dt>
          <dd data-hostname>
            <span :class="styles.value">{{ request.hostname || 'Not reported' }}</span>
            <span :class="styles.hint" data-unverified>Reported by the device, not verified</span>
          </dd>
        </div>
        <div :class="styles.row">
          <dt>IP address</dt>
          <dd :class="styles.value" data-ip>{{ request.ip }}</dd>
        </div>
        <div :class="styles.row">
          <dt>Expires</dt>
          <dd data-expires>
            <time :datetime="request.expires_at">{{ expiresIn ?? 'Expired' }}</time>
          </dd>
        </div>
      </dl>
      <div v-if="ipMismatch" :class="[styles.notice, styles.warning]" data-ip-warning>
        <PynIcon name="alert" :class="styles.icon" />
        <p :class="styles.noticeText">
          <span :class="styles.hidden">Warning: </span>This request came from {{ request.ip }}, not
          from the address you are using ({{ viewerIp }}). Approve only if you started this sign-in
          yourself.
        </p>
      </div>
      <div :class="[styles.notice, styles.access]" data-access-notice>
        <PynIcon name="shield" :class="styles.icon" />
        <p :class="styles.noticeText">
          Approving gives the command line on that device full access to your account.
        </p>
      </div>
      <div :class="styles.actions">
        <button
          type="button"
          :class="styles.primary"
          :disabled="busy || !expiresIn"
          data-approve
          @click="decide('approve')"
        >
          {{ busy && pressed === 'approve' ? 'Approving…' : 'Approve' }}
        </button>
        <button
          type="button"
          :class="styles.secondary"
          :disabled="busy"
          data-deny
          @click="decide('deny')"
        >
          {{ busy && pressed === 'deny' ? 'Denying…' : 'Deny' }}
        </button>
      </div>
    </div>

    <div v-else :class="styles.card" role="status" :data-result="result">
      <p :class="styles.resultText">
        <template v-if="result === 'approved'"
          >The command line is signed in to your account. You can close this page.</template
        >
        <template v-else-if="result === 'denied'"
          >The device was not signed in. You can close this page.</template
        >
        <template v-else
          >The code is no longer valid. Start the sign-in again on the device for a new
          code.</template
        >
      </p>
      <button
        v-if="result !== 'approved'"
        type="button"
        :class="styles.secondary"
        data-restart
        @click="emit('restart')"
      >
        Enter another code
      </button>
    </div>
  </div>
</template>

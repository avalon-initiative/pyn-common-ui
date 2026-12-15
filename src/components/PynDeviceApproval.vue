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
import { useT } from '../state/i18n.state'
import type { DeviceApprovalResult, DeviceRequest } from '../types/device.types'

const props = withDefaults(
  defineProps<{
    /** The request found for the typed code; unset shows the code field. */
    request?: DeviceRequest | null
    /** How the request ended; shown in place of everything else. */
    result?: DeviceApprovalResult | null
    now?: Date
    busy?: boolean
    error?: string
    /** Level of the page title; the component is the whole page, so it defaults to 1. */
    headingLevel?: 1 | 2 | 3 | 4 | 5 | 6
  }>(),
  { request: null, result: null, now: undefined, headingLevel: 1 },
)
const emit = defineEmits<{ submit: [code: string]; approve: []; deny: []; restart: [] }>()

const { t } = useT()
const CODE_PLACEHOLDER = 'XXXX-XXXX'
const errorId = useId()
const strayId = useId()
const view = computed(() => (props.result ? 'result' : props.request ? 'request' : 'code'))

const code = ref('')
const incomplete = ref(false)
const strays = computed(() => deviceCodeStrays(code.value))
const codeMessage = computed(() => {
  if (strays.value.length)
    return t('deviceApproval.code.strays', { chars: strays.value.join(', ') })
  return incomplete.value ? t('deviceApproval.code.incomplete') : ''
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
  props.request ? formatExpiresIn(props.request.expires_at, props.now ?? new Date(), t) : null,
)
const ipMismatch = computed(
  () =>
    !!props.request?.viewer_ip &&
    props.request.ip.trim().toLowerCase() !== props.request.viewer_ip.trim().toLowerCase(),
)

const title = computed(() => {
  const key: DeviceApprovalResult | 'code' | 'request' =
    props.result ?? (props.request ? 'request' : 'code')
  if (key === 'request') return t('deviceApproval.title.request')
  if (key === 'approved') return t('deviceApproval.title.approved')
  if (key === 'denied') return t('deviceApproval.title.denied')
  if (key === 'expired') return t('deviceApproval.title.expired')
  return t('deviceApproval.title.code')
})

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
        >{{ t('deviceApproval.code.label') }}
        <input
          :value="code"
          :class="[styles.input, styles.code]"
          name="user_code"
          autocomplete="one-time-code"
          autocapitalize="characters"
          spellcheck="false"
          :placeholder="CODE_PLACEHOLDER"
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
      <p :class="styles.note">{{ t('deviceApproval.code.note') }}</p>
      <button type="submit" :class="styles.primary" :disabled="busy">
        {{ busy ? t('deviceApproval.code.checking') : t('deviceApproval.code.continue') }}
      </button>
    </form>

    <div v-else-if="view === 'request' && request" :class="styles.card">
      <p :class="styles.note">{{ t('deviceApproval.request.check') }}</p>
      <p :class="styles.userCode" data-user-code>{{ request.user_code }}</p>
      <dl :class="styles.details">
        <div :class="styles.row">
          <dt>{{ t('deviceApproval.request.client') }}</dt>
          <dd data-client>{{ request.client }}</dd>
        </div>
        <div :class="styles.row">
          <dt>{{ t('deviceApproval.request.device') }}</dt>
          <dd data-hostname>
            <span :class="styles.value">{{
              request.hostname || t('deviceApproval.request.notReported')
            }}</span>
            <span :class="styles.hint" data-unverified>{{
              t('deviceApproval.request.unverified')
            }}</span>
          </dd>
        </div>
        <div :class="styles.row">
          <dt>{{ t('deviceApproval.request.ip') }}</dt>
          <dd :class="styles.value" data-ip>{{ request.ip }}</dd>
        </div>
        <div :class="styles.row">
          <dt>{{ t('deviceApproval.request.expires') }}</dt>
          <dd data-expires>
            <time :datetime="request.expires_at">{{
              expiresIn ?? t('deviceApproval.request.expired')
            }}</time>
          </dd>
        </div>
      </dl>
      <div v-if="ipMismatch" :class="[styles.notice, styles.warning]" data-ip-warning>
        <PynIcon name="alert" :class="styles.icon" />
        <p :class="styles.noticeText">
          <span :class="styles.hidden">{{ t('deviceApproval.request.warning') }} </span>{{
            t('deviceApproval.request.mismatch', { ip: request.ip, viewer: request.viewer_ip })
          }}
        </p>
      </div>
      <div :class="[styles.notice, styles.access]" data-access-notice>
        <PynIcon name="shield" :class="styles.icon" />
        <p :class="styles.noticeText">
          {{ t('deviceApproval.request.access') }}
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
          {{
            busy && pressed === 'approve'
              ? t('deviceApproval.request.approving')
              : t('deviceApproval.request.approve')
          }}
        </button>
        <button
          type="button"
          :class="styles.secondary"
          :disabled="busy"
          data-deny
          @click="decide('deny')"
        >
          {{
            busy && pressed === 'deny'
              ? t('deviceApproval.request.denying')
              : t('deviceApproval.request.deny')
          }}
        </button>
      </div>
    </div>

    <div v-else :class="styles.card" role="status" :data-result="result">
      <p :class="styles.resultText">
        <template v-if="result === 'approved'">{{ t('deviceApproval.result.approved') }}</template>
        <template v-else-if="result === 'denied'">{{ t('deviceApproval.result.denied') }}</template>
        <template v-else>{{ t('deviceApproval.result.expired') }}</template>
      </p>
      <button
        v-if="result !== 'approved'"
        type="button"
        :class="styles.secondary"
        data-restart
        @click="emit('restart')"
      >
        {{ t('deviceApproval.result.restart') }}
      </button>
    </div>
  </div>
</template>

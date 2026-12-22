<script setup lang="ts">
import { computed, nextTick, onMounted, ref, useId, watch } from 'vue'
import styles from '../styles/PynPasswordReset.module.scss'
import { useT } from '../state/i18n.state'
import { passwordProblem } from '../state/password.state'

const props = withDefaults(
  defineProps<{
    busy?: boolean
    /** The link is unknown, used or expired. Precedence: invalidLink, unavailable, then the form: local check, rateLimited, failed, weakMessage. */
    invalidLink?: boolean
    /** The server rejected the new password as weak; the link stays usable. */
    weakMessage?: string
    /** The server answered too many attempts. */
    rateLimited?: boolean
    /** Seconds from the Retry-After header. */
    retryAfter?: number
    /** The server has password reset switched off. */
    unavailable?: boolean
    /** Any other failure: server error, network. */
    failed?: boolean
    rules?: string[]
    minLength?: number
    requestHref?: string
    headingLevel?: 1 | 2 | 3 | 4 | 5 | 6
  }>(),
  { headingLevel: 1 },
)
const emit = defineEmits<{ submit: [password: string]; requestNew: [] }>()
const { t } = useT()
const next = ref('')
const confirm = ref('')
const tried = ref(false)
const hintId = useId()
const confirmId = useId()
const problemId = useId()
const alertBox = ref<HTMLElement>()

const showMismatch = computed(() => confirm.value !== '' && next.value !== confirm.value)
const problem = computed(() =>
  tried.value
    ? passwordProblem(
        { current: '', next: next.value, confirm: confirm.value },
        props.minLength,
        false,
      )
    : '',
)
const rateLimitText = computed(() =>
  props.retryAfter && props.retryAfter > 0
    ? t(
        'passwordReset.request.rateLimited',
        { minutes: Math.ceil(props.retryAfter / 60) },
        Math.ceil(props.retryAfter / 60),
      )
    : t('passwordReset.request.rateLimitedLater'),
)
const status = computed(() => {
  if (problem.value) return null
  if (props.rateLimited) return { kind: 'rate-limited', text: rateLimitText.value }
  if (props.failed) return { kind: 'failed', text: t('passwordReset.reset.failed') }
  return null
})
const shownError = computed(
  () => problem.value || status.value?.text || (status.value ? '' : props.weakMessage) || '',
)

async function focusAlert() {
  await nextTick()
  alertBox.value?.focus()
}

onMounted(() => {
  if (props.invalidLink || props.unavailable || shownError.value) focusAlert()
})
watch(
  () => props.invalidLink,
  (invalid) => invalid && focusAlert(),
)
watch(
  () => [props.unavailable, props.rateLimited, props.failed, props.weakMessage],
  () => (props.unavailable || shownError.value) && focusAlert(),
)
// The same outcome twice in a row does not change the props.
watch(
  () => props.busy,
  (busy, wasBusy) => {
    if (wasBusy && !busy && (status.value || props.weakMessage)) focusAlert()
  },
)

function submit() {
  tried.value = true
  if (props.busy) return
  if (
    passwordProblem(
      { current: '', next: next.value, confirm: confirm.value },
      props.minLength,
      false,
    )
  ) {
    focusAlert()
    return
  }
  emit('submit', next.value)
}
</script>

<template>
  <div :class="styles.page">
    <component :is="`h${headingLevel}`" :class="styles.title">{{
      t('passwordReset.reset.title')
    }}</component>
    <template v-if="invalidLink">
      <p ref="alertBox" :class="styles.error" role="alert" tabindex="-1" data-invalid-link>
        {{ t('passwordReset.reset.invalidLink') }}
      </p>
      <p :class="styles.aside">
        <a v-if="requestHref" :href="requestHref" :class="styles.anchor">{{
          t('passwordReset.reset.requestNew')
        }}</a>
        <button v-else type="button" :class="styles.link" @click="emit('requestNew')">
          {{ t('passwordReset.reset.requestNew') }}
        </button>
      </p>
    </template>
    <p
      v-else-if="unavailable"
      ref="alertBox"
      :class="styles.error"
      role="alert"
      tabindex="-1"
      data-unavailable
    >
      {{ t('passwordReset.request.off') }}
    </p>
    <form v-else :class="styles.card" novalidate @submit.prevent="submit">
      <p
        v-if="shownError"
        :id="problemId"
        ref="alertBox"
        :class="styles.error"
        role="alert"
        tabindex="-1"
        data-problem
        :data-rate-limited="status?.kind === 'rate-limited' ? '' : undefined"
        :data-failed="status?.kind === 'failed' ? '' : undefined"
      >
        {{ shownError }}
      </p>
      <ul
        v-if="rules?.length"
        :id="hintId"
        :class="styles.rules"
        :aria-label="t('passwordReset.reset.rules')"
      >
        <li v-for="rule in rules" :key="rule">{{ rule }}</li>
      </ul>
      <label :class="styles.field"
        >{{ t('passwordReset.reset.password') }}
        <input
          v-model="next"
          :class="styles.input"
          type="password"
          autocomplete="new-password"
          required
          :disabled="busy"
          :aria-describedby="
            [rules?.length ? hintId : '', shownError ? problemId : ''].filter(Boolean).join(' ') ||
            undefined
          "
          :aria-invalid="shownError ? 'true' : undefined"
        />
      </label>
      <div :class="styles.field">
        <label :class="styles.field"
          >{{ t('passwordReset.reset.confirm') }}
          <input
            v-model="confirm"
            :class="styles.input"
            type="password"
            autocomplete="new-password"
            required
            :disabled="busy"
            :aria-describedby="showMismatch ? confirmId : undefined"
            :aria-invalid="showMismatch ? 'true' : undefined"
          />
        </label>
        <span v-if="showMismatch" :id="confirmId" :class="styles.message" role="alert">{{
          t('passwordReset.reset.mismatch')
        }}</span>
      </div>
      <button type="submit" :class="styles.primary" :disabled="busy">
        {{ t('passwordReset.reset.submit') }}
      </button>
    </form>
  </div>
</template>

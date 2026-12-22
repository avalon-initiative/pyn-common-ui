<script setup lang="ts">
import { computed, nextTick, onMounted, ref, useId, watch } from 'vue'
import styles from '../styles/PynPasswordReset.module.scss'
import { useT } from '../state/i18n.state'

const props = withDefaults(
  defineProps<{
    /** The request went out; the same message shows whatever the server found. */
    sent?: boolean
    busy?: boolean
    /** The server answered too many attempts. */
    rateLimited?: boolean
    /** Seconds from the Retry-After header. */
    retryAfter?: number
    /** The server has password reset switched off. */
    unavailable?: boolean
    /** Any other failure: server error, network. Precedence: unavailable, rateLimited, then failed; never shown with sent. */
    failed?: boolean
    initialAccount?: string
    signInHref?: string
    headingLevel?: 1 | 2 | 3 | 4 | 5 | 6
  }>(),
  { headingLevel: 1 },
)
const emit = defineEmits<{ submit: [account: string]; back: [] }>()
const { t } = useT()
const account = ref(props.initialAccount ?? '')
const introId = useId()
const sentNote = ref<HTMLElement>()
const alertBox = ref<HTMLElement>()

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
  if (props.sent) return null
  if (props.unavailable) return { kind: 'unavailable', text: t('passwordReset.request.off') }
  if (props.rateLimited) return { kind: 'rate-limited', text: rateLimitText.value }
  if (props.failed) return { kind: 'failed', text: t('passwordReset.reset.failed') }
  return null
})

async function focusAlert() {
  await nextTick()
  alertBox.value?.focus()
}

onMounted(() => status.value && focusAlert())
watch(
  () => [props.unavailable, props.rateLimited, props.failed],
  () => status.value && focusAlert(),
)
// The same outcome twice in a row does not change the props.
watch(
  () => props.busy,
  (busy, wasBusy) => wasBusy && !busy && status.value && focusAlert(),
)
watch(
  () => props.sent,
  async (done) => {
    if (!done) return
    await nextTick()
    sentNote.value?.focus()
  },
)

function submit() {
  const value = account.value.trim()
  if (value && !props.busy) emit('submit', value)
}
</script>

<template>
  <div :class="styles.page">
    <component :is="`h${headingLevel}`" :class="styles.title">{{
      t('passwordReset.request.title')
    }}</component>
    <div v-if="sent" ref="sentNote" :class="styles.success" role="status" tabindex="-1" data-sent>
      {{ t('passwordReset.request.sent') }}
    </div>
    <form v-else :class="styles.card" @submit.prevent="submit">
      <p :id="introId" :class="styles.hint">{{ t('passwordReset.request.intro') }}</p>
      <p
        v-if="status"
        ref="alertBox"
        :class="styles.error"
        role="alert"
        tabindex="-1"
        :data-unavailable="status.kind === 'unavailable' ? '' : undefined"
        :data-rate-limited="status.kind === 'rate-limited' ? '' : undefined"
        :data-failed="status.kind === 'failed' ? '' : undefined"
      >
        {{ status.text }}
      </p>
      <label :class="styles.field"
        >{{ t('passwordReset.request.account') }}
        <input
          v-model.trim="account"
          :class="styles.input"
          autocomplete="username"
          required
          :aria-describedby="introId"
        />
      </label>
      <button type="submit" :class="styles.primary" :disabled="busy">
        {{ t('passwordReset.request.submit') }}
      </button>
    </form>
    <p :class="styles.aside">
      <a v-if="signInHref" :href="signInHref" :class="styles.anchor">{{
        t('passwordReset.request.backToSignIn')
      }}</a>
      <button v-else type="button" :class="styles.link" @click="emit('back')">
        {{ t('passwordReset.request.backToSignIn') }}
      </button>
    </p>
  </div>
</template>

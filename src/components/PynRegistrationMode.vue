<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import PynConfirmDialog from './PynConfirmDialog.vue'
import PynViewNotice from './PynViewNotice.vue'
import styles from '../styles/PynRegistrationMode.module.scss'
import { REGISTRATION_MODE_HELP, REGISTRATION_MODE_NAMES } from '../state/registration.state'
import type { RegistrationMode } from '../types/auth.types'

const props = defineProps<{
  /** The mode in force. */
  registration: RegistrationMode
  /** As the server reports it; only meaningful while `registration` is `open`. */
  emailVerification?: boolean
  /** As the server reports it; only meaningful while `registration` is `open`. */
  approval?: boolean
  busy?: boolean
  /** Disables the change. */
  readonly?: boolean
  error?: string
}>()
const emit = defineEmits<{ change: [registration: RegistrationMode] }>()

const id = useId()
const chosen = ref<RegistrationMode>(props.registration)
const confirming = ref(false)
watch(
  () => props.registration,
  (mode) => (chosen.value = mode),
)

const open = computed(() => props.registration === 'open')
const unprotected = computed(() => open.value && !props.emailVerification && !props.approval)
const locked = computed(() => props.busy || props.readonly)
const changed = computed(() => chosen.value !== props.registration)
const onOff = (on?: boolean) => (on ? 'On' : 'Off')

function submit() {
  if (!changed.value || locked.value) return
  if (chosen.value === 'open') confirming.value = true
  else emit('change', chosen.value)
}

function confirm() {
  confirming.value = false
  emit('change', 'open')
}
</script>

<template>
  <section :class="styles.panel" :aria-labelledby="`${id}-title`">
    <h2 :id="`${id}-title`" :class="styles.title">
      Registration: <span data-current>{{ REGISTRATION_MODE_NAMES[registration] }}</span>
    </h2>
    <p :class="styles.note">
      Who can create an account. This is separate from whether the server is public or private.
    </p>

    <PynViewNotice v-if="unprotected" tone="warning" title="Sign-up is unprotected">
      Registration is open with neither email verification nor approval, so anyone can create an
      account and use it at once.
    </PynViewNotice>

    <dl v-if="open" :class="styles.protections" data-protections>
      <dt>Email verification</dt>
      <dd>{{ onOff(emailVerification) }}</dd>
      <dt>Administrator approval</dt>
      <dd>{{ onOff(approval) }}</dd>
    </dl>
    <p v-else :class="styles.note" data-protections-unknown>
      Email verification and approval apply to open registration, and are shown here while it is
      open.
    </p>

    <form :class="styles.form" @submit.prevent="submit">
      <fieldset :class="styles.choices" :disabled="locked">
        <legend :class="styles.legend">Registration mode</legend>
        <div v-for="(name, mode) in REGISTRATION_MODE_NAMES" :key="mode" :class="styles.choice">
          <input
            :id="`${id}-${mode}`"
            v-model="chosen"
            type="radio"
            :name="`${id}-mode`"
            :value="mode"
            :aria-describedby="`${id}-${mode}-help`"
          />
          <label :for="`${id}-${mode}`" :class="styles.label">{{ name }}</label>
          <span :id="`${id}-${mode}-help`" :class="styles.help">{{
            REGISTRATION_MODE_HELP[mode]
          }}</span>
        </div>
      </fieldset>
      <p v-if="error" :class="styles.error" role="alert">{{ error }}</p>
      <button type="submit" :class="styles.primary" :disabled="locked || !changed">
        Change registration
      </button>
    </form>

    <PynConfirmDialog
      :open="confirming"
      title="Open registration?"
      confirm-label="Open registration"
      :busy="busy"
      @close="confirming = false"
      @confirm="confirm"
    >
      <p :class="styles.effect">
        Anyone who can reach the server will be able to create an account. Unless email verification
        or administrator approval is on, new accounts work at once.
      </p>
    </PynConfirmDialog>
  </section>
</template>

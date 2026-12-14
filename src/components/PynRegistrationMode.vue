<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { computed, ref, useId, watch } from 'vue'
import PynConfirmDialog from './PynConfirmDialog.vue'
import PynViewNotice from './PynViewNotice.vue'
import styles from '../styles/PynRegistrationMode.module.scss'
import { REGISTRATION_MODE_HELP, REGISTRATION_MODE_NAMES } from '../state/registration.state'
import type { RegistrationMode, SignUpProtections } from '../types/auth.types'

const props = defineProps<{
  /** The mode in force. */
  registration: RegistrationMode
  /** The configured values, whatever the mode; leave unset when they are not known. */
  protections?: SignUpProtections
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
const off = computed(
  () => !!props.protections && !props.protections.email_verification && !props.protections.approval,
)
const rows = computed(() => {
  if (!props.protections) return []
  const onOff = (on: boolean) => (on ? 'On' : 'Off')
  return [
    { name: 'Email verification', value: onOff(props.protections.email_verification) },
    { name: 'Administrator approval', value: onOff(props.protections.approval) },
  ]
})
const locked = computed(() => props.busy || props.readonly)
const changed = computed(() => chosen.value !== props.registration)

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

    <PynViewNotice v-if="open && off" tone="warning" title="Sign-up is unprotected">
      Registration is open with neither email verification nor approval, so anyone can create an
      account and use it at once.
    </PynViewNotice>

    <template v-if="protections">
      <dl :class="styles.protections" data-protections>
        <template v-for="row in rows" :key="row.name">
          <dt>{{ row.name }}</dt>
          <dd>{{ row.value }}</dd>
        </template>
      </dl>
      <p v-if="!open" :class="styles.note">These apply once registration is open.</p>
    </template>
    <p v-else :class="styles.note" data-protections-unknown>
      Whether email verification and administrator approval are on is not available.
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
        Anyone who can reach the server will be able to create an account.
      </p>
      <template v-if="protections">
        <dl :class="styles.protections">
          <template v-for="row in rows" :key="row.name">
            <dt>{{ row.name }}</dt>
            <dd>{{ row.value }}</dd>
          </template>
        </dl>
        <p v-if="off" :class="styles.effect">
          <strong>With both off, new accounts work at once.</strong>
        </p>
      </template>
      <p v-else :class="styles.effect">
        Whether email verification or administrator approval is on is not available. With both off,
        new accounts work at once.
      </p>
    </PynConfirmDialog>
  </section>
</template>

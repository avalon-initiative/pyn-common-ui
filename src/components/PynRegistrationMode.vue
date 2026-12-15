<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import I18nT from './PynI18nT.vue'
import PynConfirmDialog from './PynConfirmDialog.vue'
import PynViewNotice from './PynViewNotice.vue'
import styles from '../styles/PynRegistrationMode.module.scss'
import { useT } from '../state/i18n.state'
import {
  REGISTRATION_MODES,
  registrationModeHelp,
  registrationModeName,
} from '../state/registration.state'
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

const { t } = useT()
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
  const onOff = (on: boolean) => (on ? t('registrationMode.on') : t('registrationMode.off'))
  return [
    {
      name: t('registrationMode.emailVerification'),
      value: onOff(props.protections.email_verification),
    },
    { name: t('registrationMode.approval'), value: onOff(props.protections.approval) },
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
      <I18nT keypath="registrationMode.title">
        <template #mode
          ><span data-current>{{ registrationModeName(registration, t) }}</span></template
        >
      </I18nT>
    </h2>
    <p :class="styles.note">
      {{ t('registrationMode.note') }}
    </p>

    <PynViewNotice
      v-if="open && off"
      tone="warning"
      :title="t('registrationMode.unprotected.title')"
    >
      {{ t('registrationMode.unprotected.text') }}
    </PynViewNotice>

    <template v-if="protections">
      <dl :class="styles.protections" data-protections>
        <template v-for="row in rows" :key="row.name">
          <dt>{{ row.name }}</dt>
          <dd>{{ row.value }}</dd>
        </template>
      </dl>
      <p v-if="!open" :class="styles.note">{{ t('registrationMode.applyWhenOpen') }}</p>
    </template>
    <p v-else :class="styles.note" data-protections-unknown>
      {{ t('registrationMode.unknown') }}
    </p>

    <form :class="styles.form" @submit.prevent="submit">
      <fieldset :class="styles.choices" :disabled="locked">
        <legend :class="styles.legend">{{ t('registrationMode.legend') }}</legend>
        <div v-for="mode in REGISTRATION_MODES" :key="mode" :class="styles.choice">
          <input
            :id="`${id}-${mode}`"
            v-model="chosen"
            type="radio"
            :name="`${id}-mode`"
            :value="mode"
            :aria-describedby="`${id}-${mode}-help`"
          />
          <label :for="`${id}-${mode}`" :class="styles.label">{{
            registrationModeName(mode, t)
          }}</label>
          <span :id="`${id}-${mode}-help`" :class="styles.help">{{
            registrationModeHelp(mode, t)
          }}</span>
        </div>
      </fieldset>
      <p v-if="error" :class="styles.error" role="alert">{{ error }}</p>
      <button type="submit" :class="styles.primary" :disabled="locked || !changed">
        {{ t('registrationMode.change') }}
      </button>
    </form>

    <PynConfirmDialog
      :open="confirming"
      :title="t('registrationMode.dialog.title')"
      :confirm-label="t('registrationMode.dialog.confirm')"
      :busy="busy"
      @close="confirming = false"
      @confirm="confirm"
    >
      <p :class="styles.effect">
        {{ t('registrationMode.dialog.effect') }}
      </p>
      <template v-if="protections">
        <dl :class="styles.protections">
          <template v-for="row in rows" :key="row.name">
            <dt>{{ row.name }}</dt>
            <dd>{{ row.value }}</dd>
          </template>
        </dl>
        <p v-if="off" :class="styles.effect">
          <strong>{{ t('registrationMode.dialog.bothOff') }}</strong>
        </p>
      </template>
      <p v-else :class="styles.effect">
        {{ t('registrationMode.dialog.unknown') }}
      </p>
    </PynConfirmDialog>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import styles from '../styles/PynSignIn.module.scss'
import PynAccountNotice from './PynAccountNotice.vue'
import PynDismissButton from './PynDismissButton.vue'
import PynLogo from './PynLogo.vue'
import { AUTO_DISMISS_MS, useAutoDismiss } from '../state/auto-dismiss.state'
import { externalSignInUrl, signInErrorMessage } from '../state/account.state'
import { useT } from '../state/i18n.state'
import type {
  BlockedStatus,
  ExternalProvider,
  RegisterForm,
  RegistrationMode,
  SignInForm,
  SignInView,
} from '../types/auth.types'

const props = withDefaults(
  defineProps<{
    registration: RegistrationMode | null
    external?: ExternalProvider | null
    passwordSignIn?: boolean
    passkeys?: boolean
    returnTo?: string
    callbackError?: string
    /** The server can send mail: the email is required at sign-up; otherwise it is an optional field. */
    emailVerification?: boolean
    /** Replaces the default note shown when the server sends no confirmation email. */
    noEmailNote?: string
    notice?: { status: BlockedStatus; user?: string } | null
    resent?: boolean
    busy?: boolean
    error?: string
    nameMessage?: string
    /** The name as it will be stored; shown as a preview hint in register mode. */
    nameCanonical?: string
    initialUsername?: string
    /** Prefills the invitation code, as from a sign-up link. */
    initialInvite?: string
    /** The password rule, shown under the new password from the start. */
    passwordHint?: string
    /** Shows a checkbox (v-model:remember) that keeps the user name on this device. */
    rememberOption?: boolean
    /** Shows a checkbox (v-model:stay-signed-in) under the password that keeps the session. */
    staySignedInOption?: boolean
    /** Milliseconds before the error fades; 0 keeps it until it is closed. */
    errorAutoDismissMs?: number
    /** Keeps the error until it is closed, for errors that need action. */
    errorPersistent?: boolean
    /** View shown first, and again when this changes; `register` needs open or invite registration. */
    initialView?: SignInView
    /** Level of the page title; the component is the whole page, so it defaults to 1. */
    headingLevel?: 1 | 2 | 3 | 4 | 5 | 6
    /** A link under the form, such as "What is pyn?" to the public platform page. */
    infoLink?: { label: string; href: string }
    /** Turns the logo into a link home. */
    homeHref?: string
    /** Accessible name of the home link; defaults to "Home". */
    homeLabel?: string
    /** Shown beside "I have an invitation" on invite-only servers, such as a page to ask for one. */
    inviteLink?: { label: string; href: string }
    /** Shows "Forgot password?" under the password field, linking to the reset request page; left out, no link. */
    forgotPasswordHref?: string
  }>(),
  { passwordSignIn: true, errorAutoDismissMs: AUTO_DISMISS_MS, headingLevel: 1 },
)
const remember = defineModel<boolean>('remember', { default: false })
const staySignedIn = defineModel<boolean>('staySignedIn', { default: false })

const emit = defineEmits<{
  signIn: [SignInForm]
  register: [RegisterForm]
  resend: [string]
  dismiss: []
  dismissError: []
  nameInput: [name: string]
  passkey: []
  'update:view': [view: SignInView]
}>()

const { t } = useT()
const nameMessageId = useId()
const confirmMessageId = useId()
const canonicalId = useId()
const emailHintId = useId()
const passwordHintId = useId()

const canRegister = computed(() => props.registration === 'open' || props.registration === 'invite')
const wantedView = (): SignInView =>
  props.initialView === 'register' && canRegister.value ? 'register' : 'sign-in'
const view = ref<SignInView>(wantedView())
watch(wantedView, (v) => (view.value = v))
watch(view, (v) => emit('update:view', v))
const adminForm = ref(false)
const showForm = computed(() => props.passwordSignIn || adminForm.value)
const shownError = computed(
  () => props.error || (props.callbackError ? signInErrorMessage(props.callbackError, t) : ''),
)
const errorFade = useAutoDismiss({
  delay: () => (props.errorPersistent ? 0 : props.errorAutoDismissMs),
  onDismiss: () => emit('dismissError'),
})
watch([shownError, () => props.busy], () => errorFade.restart())
const username = ref(props.initialUsername ?? '')
watch(
  () => props.initialUsername,
  (name) => {
    if (name && !username.value) username.value = name
  },
)
const password = ref('')
const confirm = ref('')
const invite = ref(props.initialInvite ?? '')
watch(
  () => props.initialInvite,
  (code) => {
    if (code && !invite.value) invite.value = code
  },
)
const email = ref('')

const showCanonical = computed(() => view.value === 'register' && !!props.nameCanonical)
const nameDescribedBy = computed(
  () =>
    [props.nameMessage ? nameMessageId : '', showCanonical.value ? canonicalId : '']
      .filter(Boolean)
      .join(' ') || undefined,
)
const emailRequired = computed(() => props.registration === 'open' && !!props.emailVerification)
const showNoEmailNote = computed(
  () =>
    view.value === 'register' && props.registration === 'open' && props.emailVerification === false,
)
const needsInvite = computed(() => props.registration === 'invite')
const mismatch = computed(() => view.value === 'register' && password.value !== confirm.value)
const showMismatch = computed(() => mismatch.value && confirm.value !== '')
const title = computed(() =>
  view.value === 'register' ? t('signIn.title.register') : t('signIn.title.signIn'),
)
const heading = computed(() =>
  view.value === 'register' ? t('signIn.heading.register') : t('signIn.heading.signIn'),
)

function submit() {
  if (mismatch.value) return
  if (view.value === 'sign-in') {
    const form: SignInForm = { username: username.value, password: password.value }
    if (props.rememberOption) form.remember = remember.value
    if (props.staySignedInOption) form.staySignedIn = staySignedIn.value
    emit('signIn', form)
  } else {
    emit('register', {
      username: username.value,
      password: password.value,
      email: email.value || undefined,
      invite: invite.value.trim() || undefined,
    })
  }
}
</script>

<template>
  <PynAccountNotice
    v-if="notice"
    :status="notice.status"
    :user="notice.user"
    :busy="busy"
    :sent="resent"
    :error="error"
    :email-verification="emailVerification"
    :no-email-note="noEmailNote"
    @resend="(address) => emit('resend', address)"
    @back="emit('dismiss')"
  />
  <div v-else :class="styles.page">
    <div :class="styles.logo" data-logo>
      <a
        v-if="homeHref"
        :href="homeHref"
        :class="styles.home"
        :aria-label="homeLabel || t('signIn.homeLabel')"
      >
        <slot name="logo"><PynLogo variant="full" decorative :size="40" /></slot>
      </a>
      <slot v-else name="logo"><PynLogo variant="full" decorative :size="40" /></slot>
    </div>
    <component :is="`h${headingLevel}`" :class="styles.title">{{ heading }}</component>

    <div
      v-if="shownError && errorFade.phase.value !== 'gone'"
      :class="[styles.error, errorFade.phase.value === 'fading' && styles.fading]"
      role="alert"
      v-on="errorFade.handlers"
    >
      <span>{{ shownError }}</span>
      <PynDismissButton @click="errorFade.close" />
    </div>

    <form :class="styles.card" @submit.prevent="submit">
      <template v-if="showForm">
        <label :class="styles.field"
          >{{ t('signIn.username.label') }}
          <input
            v-model.trim="username"
            :class="styles.input"
            autocomplete="username"
            required
            :aria-describedby="nameDescribedBy"
            :aria-invalid="nameMessage ? 'true' : undefined"
            @input="emit('nameInput', username)"
          />
          <span v-if="showCanonical" :id="canonicalId" :class="styles.hint" data-canonical>{{
            t('signIn.username.canonical', { name: nameCanonical })
          }}</span>
          <span v-if="nameMessage" :id="nameMessageId" :class="styles.message">{{
            nameMessage
          }}</span>
        </label>
        <label v-if="view === 'sign-in' && rememberOption" :class="styles.check"
          ><input v-model="remember" type="checkbox" data-remember />{{
            t('signIn.remember')
          }}</label
        >
        <label :class="styles.field"
          >{{ t('signIn.password.label') }}
          <input
            v-model="password"
            :class="styles.input"
            type="password"
            :autocomplete="view === 'register' ? 'new-password' : 'current-password'"
            required
            :aria-describedby="view === 'register' && passwordHint ? passwordHintId : undefined"
          />
          <span
            v-if="view === 'register' && passwordHint"
            :id="passwordHintId"
            :class="styles.hint"
            data-password-hint
            >{{ passwordHint }}</span
          >
        </label>
        <a
          v-if="view === 'sign-in' && forgotPasswordHref"
          :href="forgotPasswordHref"
          :class="styles.infoLink"
          data-forgot-password
          >{{ t('passwordReset.forgotLink') }}</a
        >
        <label v-if="view === 'sign-in' && staySignedInOption" :class="styles.check"
          ><input v-model="staySignedIn" type="checkbox" data-stay-signed-in />{{
            t('signIn.staySignedIn')
          }}</label
        >
        <label v-if="view === 'register'" :class="styles.field"
          >{{ t('signIn.confirm.label') }}
          <input
            v-model="confirm"
            :class="styles.input"
            type="password"
            autocomplete="new-password"
            required
            :aria-describedby="showMismatch ? confirmMessageId : undefined"
            :aria-invalid="showMismatch ? 'true' : undefined"
          />
          <span v-if="showMismatch" :id="confirmMessageId" :class="styles.message" role="alert">{{
            t('signIn.confirm.mismatch')
          }}</span>
        </label>
        <label v-if="view === 'register' && needsInvite" :class="styles.field"
          >{{ t('signIn.invite.label') }}
          <input v-model.trim="invite" :class="styles.input" autocomplete="off" required />
        </label>
        <label v-if="view === 'register'" :class="styles.field"
          >{{ emailRequired ? t('signIn.email.labelRequired') : t('signIn.email.labelOptional') }}
          <input
            v-model.trim="email"
            :class="styles.input"
            type="email"
            autocomplete="email"
            :required="emailRequired"
            :aria-describedby="emailRequired ? undefined : emailHintId"
          />
          <span v-if="!emailRequired" :id="emailHintId" :class="styles.hint" data-email-hint>{{
            t('signIn.email.hint')
          }}</span>
        </label>
      </template>

      <p v-if="showNoEmailNote" :class="styles.note" data-no-email>
        {{ noEmailNote ?? t('signIn.email.noMailNote') }}
      </p>

      <button v-if="showForm" type="submit" :class="styles.primary" :disabled="busy || mismatch">
        {{ title }}
      </button>

      <button
        v-if="passkeys && view === 'sign-in'"
        type="button"
        :class="styles.provider"
        :disabled="busy"
        @click="emit('passkey')"
      >
        {{ t('signIn.passkey') }}
      </button>
      <a
        v-if="external"
        :class="styles.provider"
        :href="externalSignInUrl(external.sign_in_url, returnTo)"
        >{{ t('signIn.provider', { name: external.name }) }}</a
      >
    </form>

    <p v-if="!showForm" :class="styles.aside">
      <button type="button" :class="styles.link" @click="adminForm = true">
        {{ t('signIn.adminSignIn') }}
      </button>
    </p>

    <p v-if="showForm && (view === 'register' || canRegister)" :class="styles.aside">
      <span v-if="view === 'sign-in' && canRegister" :class="styles.asideText">{{
        t('signIn.newHere')
      }}</span>
      <span v-else-if="view === 'register'" :class="styles.asideText">{{
        t('signIn.alreadyRegistered')
      }}</span>
      <button
        v-if="view !== 'sign-in'"
        type="button"
        :class="styles.link"
        @click="view = 'sign-in'"
      >
        {{ t('signIn.title.signIn') }}
      </button>
      <button
        v-if="view !== 'register' && canRegister"
        type="button"
        :class="styles.link"
        @click="view = 'register'"
      >
        {{ needsInvite ? t('signIn.haveInvitation') : t('signIn.title.register') }}
      </button>
      <a
        v-if="view === 'sign-in' && needsInvite && inviteLink"
        :href="inviteLink.href"
        :class="styles.infoLink"
        data-invite-link
        >{{ inviteLink.label }}</a
      >
    </p>

    <p v-if="infoLink" :class="styles.info">
      <a :href="infoLink.href" :class="styles.infoLink" data-info-link>{{ infoLink.label }}</a>
    </p>
  </div>
</template>

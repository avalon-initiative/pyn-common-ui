<script setup lang="ts">
import { computed, reactive, ref, useId } from 'vue'
import I18nT from './PynI18nT.vue'
import styles from '../styles/PynSetup.module.scss'
import { useT } from '../state/i18n.state'
import { SETUP_STEPS, registrationLabel, stepComplete } from '../state/setup.state'
import type { RegistrationMode, SetupForm } from '../types/auth.types'

const props = defineProps<{
  serverName?: string
  publicUrl?: string
  registration: RegistrationMode
  done?: boolean
  busy?: boolean
  error?: string
  nameMessage?: string
  suggestSecondAdmin?: boolean
}>()

const emit = defineEmits<{
  finish: [SetupForm]
  signIn: []
  manageAdmins: []
  nameInput: [name: string]
}>()

const { t } = useT()
const SETUP_TOKEN_ENV = 'PYN_SETUP_TOKEN'
const ADDRESS_PLACEHOLDER = 'https://pyn.example.com'
const nameMessageId = useId()
const confirmMessageId = useId()

const index = ref(0)
const form = reactive<SetupForm>({
  token: '',
  username: '',
  password: '',
  email: '',
  server_name: props.serverName ?? '',
  public_url: props.publicUrl ?? '',
  registration: props.registration,
})

const confirm = ref('')

const step = computed(() => SETUP_STEPS[index.value])
const last = computed(() => index.value === SETUP_STEPS.length - 1)
const title = computed(() => {
  if (step.value === 'token') return t('setup.title.token')
  if (step.value === 'admin') return t('setup.title.admin')
  if (step.value === 'server') return t('setup.title.server')
  if (step.value === 'registration') return t('setup.title.registration')
  if (step.value === 'review') return t('setup.title.review')
  return t('setup.title.welcome')
})
const modes = ['open', 'invite', 'closed'] as const

const mismatch = computed(() => step.value === 'admin' && form.password !== confirm.value)
const showMismatch = computed(() => mismatch.value && confirm.value !== '')

function next() {
  if (mismatch.value || !stepComplete(step.value, form)) return
  if (last.value) emit('finish', { ...form })
  else index.value += 1
}
</script>

<template>
  <div v-if="done" :class="styles.page">
    <span :class="styles.mark" aria-hidden="true">PYN</span>
    <h2 :class="styles.title">{{ t('setup.done.title') }}</h2>
    <p v-if="error" :class="styles.error" role="alert">{{ error }}</p>
    <section :class="styles.card">
      <p :class="styles.note">
        {{ t('setup.done.note', { user: form.username }) }}
      </p>
      <p v-if="suggestSecondAdmin" :class="styles.note">
        <I18nT keypath="setup.done.secondAdmin">
          <template #page>
            <button type="button" :class="styles.link" @click="emit('manageAdmins')">
              {{ t('setup.done.adminPage') }}
            </button>
          </template>
        </I18nT>
      </p>
      <button type="button" :class="styles.primary" :disabled="busy" @click="emit('signIn')">
        {{ t('setup.done.signIn') }}
      </button>
    </section>
  </div>
  <div v-else :class="styles.page">
    <span :class="styles.mark" aria-hidden="true">PYN</span>
    <h2 :class="styles.title">{{ title }}</h2>
    <p :class="styles.progress">
      {{ t('setup.progress', { step: index + 1, total: SETUP_STEPS.length }) }}
    </p>
    <p v-if="error" :class="styles.error" role="alert">{{ error }}</p>
    <form :class="styles.card" @submit.prevent="next">
      <template v-if="step === 'welcome'">
        <p :class="styles.note">
          {{ t('setup.welcome') }}
        </p>
      </template>

      <template v-else-if="step === 'token'">
        <p :class="styles.note">
          <I18nT keypath="setup.token.note">
            <template #setting
              ><code>{{ SETUP_TOKEN_ENV }}</code></template
            >
          </I18nT>
        </p>
        <label :class="styles.field"
          >{{ t('setup.token.label') }}
          <input v-model.trim="form.token" :class="styles.input" autocomplete="off" required />
        </label>
      </template>

      <template v-else-if="step === 'admin'">
        <label :class="styles.field"
          >{{ t('setup.admin.username') }}
          <input
            v-model.trim="form.username"
            :class="styles.input"
            autocomplete="username"
            required
            :aria-describedby="nameMessage ? nameMessageId : undefined"
            :aria-invalid="nameMessage ? 'true' : undefined"
            @input="emit('nameInput', form.username)"
          />
          <span v-if="nameMessage" :id="nameMessageId" :class="styles.message">{{
            nameMessage
          }}</span>
        </label>
        <label :class="styles.field"
          >{{ t('setup.admin.password') }}
          <input
            v-model="form.password"
            :class="styles.input"
            type="password"
            autocomplete="new-password"
            required
          />
        </label>
        <label :class="styles.field"
          >{{ t('setup.admin.confirm') }}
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
            t('setup.admin.mismatch')
          }}</span>
        </label>
        <label :class="styles.field"
          >{{ t('setup.admin.email') }}
          <input
            v-model.trim="form.email"
            :class="styles.input"
            type="email"
            autocomplete="email"
          />
        </label>
      </template>

      <template v-else-if="step === 'server'">
        <label :class="styles.field"
          >{{ t('setup.server.name') }}
          <input v-model.trim="form.server_name" :class="styles.input" />
        </label>
        <label :class="styles.field"
          >{{ t('setup.server.address') }}
          <input
            v-model.trim="form.public_url"
            :class="styles.input"
            type="url"
            :placeholder="ADDRESS_PLACEHOLDER"
          />
        </label>
      </template>

      <template v-else-if="step === 'registration'">
        <label v-for="mode in modes" :key="mode" :class="styles.choice"
          ><input v-model="form.registration" type="radio" name="registration" :value="mode" />
          {{ registrationLabel(mode, t) }}</label
        >
        <p :class="styles.note">
          {{ t('setup.registration.mailNote') }}
        </p>
      </template>

      <dl v-else :class="styles.review">
        <dt>{{ t('setup.review.admin') }}</dt>
        <dd>{{ form.username }}</dd>
        <dt>{{ t('setup.review.email') }}</dt>
        <dd>{{ form.email || t('setup.review.none') }}</dd>
        <dt>{{ t('setup.review.name') }}</dt>
        <dd>{{ form.server_name || t('setup.review.none') }}</dd>
        <dt>{{ t('setup.review.address') }}</dt>
        <dd>{{ form.public_url || t('setup.review.none') }}</dd>
        <dt>{{ t('setup.review.registration') }}</dt>
        <dd>{{ registrationLabel(form.registration, t) }}</dd>
      </dl>

      <div :class="styles.actions">
        <button v-if="index > 0" type="button" :class="styles.link" @click="index -= 1">
          {{ t('setup.back') }}
        </button>
        <button type="submit" :class="styles.primary" :disabled="busy || mismatch">
          {{
            last ? t('setup.finish') : step === 'welcome' ? t('setup.begin') : t('setup.continue')
          }}
        </button>
      </div>
    </form>
  </div>
</template>

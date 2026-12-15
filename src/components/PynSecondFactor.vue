<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { computed, ref, watch } from 'vue'
import styles from '../styles/PynSecondFactor.module.scss'
import type {
  SecondFactorForm,
  SecondFactorKind,
  SecondFactorMethod,
} from '../types/two-factor.types'

const props = withDefaults(
  defineProps<{
    /** Methods the account holds; unset means authenticator and recovery, plus `passkeys`; empty means none can be used here. */
    methods?: SecondFactorMethod[]
    passkeys?: boolean
    busy?: boolean
    error?: string
    /** One line shown with the recovery option. */
    recoveryHint?: string
    /** Optional closing line, for example who can help when no factor is available. */
    helpHint?: string
    /** For a dialog: no page mark or heading, the card flat, and the cancel button a plain button. */
    compact?: boolean
    /** Label of the cancel button; defaults to Cancel when compact, else Back to sign in. */
    cancelLabel?: string
  }>(),
  {
    methods: undefined,
    cancelLabel: undefined,
    recoveryHint: 'Recovery codes were shown once when two-step verification was turned on.',
  },
)
const emit = defineEmits<{ submit: [SecondFactorForm]; passkey: []; cancel: [] }>()

const ORDER: SecondFactorMethod[] = ['totp', 'passkey', 'recovery']
const offered = computed(() =>
  ORDER.filter((m) =>
    props.methods ? props.methods.includes(m) : m !== 'passkey' || props.passkeys,
  ),
)
const cancelText = computed(
  () => props.cancelLabel ?? (props.compact ? 'Cancel' : 'Back to sign in'),
)
const unusable = computed(() => props.methods !== undefined && offered.value.length === 0)
const first = () => offered.value[0] ?? 'recovery'

const view = ref<SecondFactorMethod>(first())
const code = ref('')
const recovery = computed(() => view.value === 'recovery')
const others = computed(() => offered.value.filter((m) => m !== view.value))

watch(offered, (list, before) => {
  if (!before.length || !list.includes(view.value)) show(first())
})

function show(method: SecondFactorMethod) {
  view.value = method
  code.value = ''
}

function choose(method: SecondFactorMethod) {
  if (method === 'passkey') emit('passkey')
  else show(method)
}

function send() {
  const value = code.value.trim()
  if (view.value !== 'passkey' && value)
    emit('submit', { kind: view.value as SecondFactorKind, code: value })
}

const LABELS: Record<SecondFactorMethod, string> = {
  totp: 'Use an authenticator code',
  passkey: 'Use a passkey',
  recovery: 'Use a recovery code',
}
</script>

<template>
  <div :class="[styles.page, compact && styles.compact]" :data-compact="compact || undefined">
    <span v-if="!compact" :class="styles.mark" aria-hidden="true">PYN</span>
    <h2 v-if="!compact" :class="styles.title">Two-Step Verification</h2>
    <p v-if="error" :class="styles.error" role="alert">{{ error }}</p>
    <div v-if="unusable" :class="styles.card">
      <p :class="styles.note" role="status" data-no-method>
        No second-step method can be used here.
      </p>
      <p v-if="helpHint" :class="styles.hint" data-help-hint>{{ helpHint }}</p>
    </div>
    <form
      v-else
      :class="styles.card"
      :aria-label="compact ? 'Two-step verification' : undefined"
      @submit.prevent="send"
    >
      <template v-if="view === 'passkey'">
        <p :class="styles.note">Use a passkey or security key registered to this account.</p>
        <button type="button" :class="styles.primary" :disabled="busy" @click="emit('passkey')">
          {{ busy ? 'Verifying…' : 'Use a passkey' }}
        </button>
      </template>
      <template v-else>
        <p :class="styles.note">
          {{
            recovery
              ? 'Enter one of your recovery codes. Each works once.'
              : 'Enter the six-digit code from your authenticator app.'
          }}
        </p>
        <label :class="styles.field"
          >{{ recovery ? 'Recovery code' : 'Authentication code' }}
          <input
            v-model="code"
            :class="styles.input"
            :inputmode="recovery ? 'text' : 'numeric'"
            :autocomplete="recovery ? 'off' : 'one-time-code'"
            required
            :disabled="busy"
          />
        </label>
        <button type="submit" :class="styles.primary" :disabled="busy">
          {{ busy ? 'Verifying…' : 'Verify' }}
        </button>
      </template>
      <section
        v-if="others.length"
        :class="styles.alternatives"
        aria-labelledby="pyn-second-factor-other"
      >
        <h3 id="pyn-second-factor-other" :class="styles.heading">Other Ways to Verify</h3>
        <ul :class="styles.options">
          <li v-for="m in others" :key="m" :class="styles.option">
            <button type="button" :class="styles.choice" :disabled="busy" @click="choose(m)">
              {{ LABELS[m] }}
            </button>
            <p v-if="m === 'recovery'" :class="styles.hint" data-recovery-hint>
              {{ recoveryHint }}
            </p>
          </li>
        </ul>
      </section>
      <p v-if="helpHint" :class="styles.hint" data-help-hint>{{ helpHint }}</p>
    </form>
    <p :class="styles.aside">
      <button
        type="button"
        :class="compact ? styles.cancel : styles.link"
        data-cancel
        @click="emit('cancel')"
      >
        {{ cancelText }}
      </button>
    </p>
  </div>
</template>

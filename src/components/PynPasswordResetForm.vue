<script setup lang="ts">
import { computed, nextTick, ref, useId, watch } from 'vue'
import styles from '../styles/PynPasswordReset.module.scss'
import { useT } from '../state/i18n.state'

const props = withDefaults(
  defineProps<{
    busy?: boolean
    /** The link is unknown, used or expired. */
    invalidLink?: boolean
    /** The server rejected the new password as weak; the link stays usable. */
    weakMessage?: string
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
const newInput = ref<HTMLInputElement>()

const tooShort = computed(() => !!props.minLength && next.value.length < props.minLength)
const showMismatch = computed(() => confirm.value !== '' && next.value !== confirm.value)
const problem = computed(() => {
  if (!tried.value) return ''
  if (tooShort.value) return t('passwordReset.reset.tooShort', { min: props.minLength })
  return ''
})
const shownError = computed(() => problem.value || props.weakMessage || '')

watch([() => props.invalidLink, shownError], async ([invalid, error]) => {
  if (!invalid && !error) return
  await nextTick()
  if (invalid) alertBox.value?.focus()
  else newInput.value?.focus()
})

function submit() {
  tried.value = true
  if (props.busy || !next.value || tooShort.value || next.value !== confirm.value) return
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
    <form v-else :class="styles.card" novalidate @submit.prevent="submit">
      <p v-if="shownError" :id="problemId" :class="styles.error" role="alert" data-problem>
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
          ref="newInput"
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
        <span v-if="showMismatch" :id="confirmId" :class="styles.message" role="alert">{{
          t('passwordReset.reset.mismatch')
        }}</span>
      </label>
      <button type="submit" :class="styles.primary" :disabled="busy">
        {{ t('passwordReset.reset.submit') }}
      </button>
    </form>
  </div>
</template>

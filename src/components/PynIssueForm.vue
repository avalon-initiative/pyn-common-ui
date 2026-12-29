<script setup lang="ts">
import { computed, ref } from 'vue'
import PynSelect from './PynSelect.vue'
import PynTextArea from './PynTextArea.vue'
import PynTextField from './PynTextField.vue'
import styles from '../styles/PynIssueForm.module.scss'
import { useT } from '../state/i18n.state'
import { ISSUE_TYPES, isInternal, issueTypeName } from '../state/issue.state'
import type { NewIssue } from '../types/issue.types'

const props = defineProps<{
  busy?: boolean
  error?: string
  /** Heading above the form; empty hides it. */
  heading?: string
  titleMax?: number
  /** Types offered, by default the built-in ones; empty hides the select. */
  types?: readonly string[]
  /** Who will see the new issue; anything but `public` says it is team-only. */
  visibility?: string
  /** Adds a Cancel link; without it, `cancelable` adds a button that emits `cancel`. */
  cancelHref?: string
  cancelable?: boolean
}>()
const { t } = useT()
const title = defineModel<string>('title', { default: '' })
const body = defineModel<string>('body', { default: '' })
const type = defineModel<string>('type', { default: 'issue' })
const emit = defineEmits<{ submit: [issue: NewIssue]; cancel: [] }>()

const options = computed(() =>
  (props.types ?? ISSUE_TYPES).map((v) => ({ value: v, label: issueTypeName(v, t) })),
)
// A type that is not offered falls back to the first one.
const chosen = computed({
  get: () =>
    options.value.some((o) => o.value === type.value)
      ? type.value
      : (options.value[0]?.value ?? ''),
  set: (v: string) => (type.value = v),
})

const tried = ref(false)
const titleProblem = computed(() =>
  tried.value && !title.value.trim() ? t('issueForm.problem.title') : '',
)

function submit() {
  tried.value = true
  if (!title.value.trim() || props.busy) return
  const issue: NewIssue = { title: title.value.trim(), body: body.value }
  if (options.value.length) issue.type = chosen.value
  emit('submit', issue)
}
</script>

<template>
  <form :class="styles.form" data-issue-form novalidate @submit.prevent="submit">
    <header v-if="heading !== ''" :class="styles.header">
      <h1 :class="styles.heading">{{ heading ?? t('issueForm.heading') }}</h1>
    </header>
    <div :class="styles.box">
      <p v-if="visibility && isInternal({ visibility })" :class="styles.notice" data-internal>
        {{ t('issueForm.internal') }}
      </p>
      <PynTextField
        v-model="title"
        :label="t('issueForm.title')"
        required
        :maxlength="titleMax ?? 256"
        :counter="false"
        :error="titleProblem"
        :disabled="busy"
      />
      <PynSelect
        v-if="options.length"
        v-model="chosen"
        :label="t('issueForm.typeLabel')"
        :options="options"
        :disabled="busy"
      />
      <PynTextArea
        v-model="body"
        :label="t('issueForm.descriptionLabel')"
        :placeholder="t('issueForm.descriptionPlaceholder')"
        :help="t('issueForm.descriptionHelp')"
        :rows="8"
        :disabled="busy"
        @submit="submit"
      />
      <p v-if="error" :class="styles.error" role="alert">{{ error }}</p>
      <div :class="styles.actions">
        <a v-if="cancelHref" :href="cancelHref" :class="styles.cancel">{{
          t('issueForm.cancel')
        }}</a>
        <button
          v-else-if="cancelable"
          type="button"
          :class="styles.cancel"
          :disabled="busy"
          data-cancel
          @click="emit('cancel')"
        >
          {{ t('issueForm.cancel') }}
        </button>
        <button type="submit" :class="styles.submit" :disabled="busy" data-submit>
          {{ busy ? t('issueForm.creating') : t('issueForm.create') }}
        </button>
      </div>
    </div>
  </form>
</template>

<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import PynSelect from './PynSelect.vue'
import PynSwitch from './PynSwitch.vue'
import PynIcon from './PynIcon.vue'
import PynTextArea from './PynTextArea.vue'
import PynTextField from './PynTextField.vue'
import styles from '../styles/PynIssueForm.module.scss'
import { useT } from '../state/i18n.state'
import {
  ISSUE_TYPES,
  isInternal,
  issueTypeName,
  milestoneEntry,
  milestoneKey,
  milestonePick,
} from '../state/issue.state'
import type { Milestone, MilestoneScope, NewIssue } from '../types/issue.types'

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
  /** Offers the team-only switch, bound to `v-model:internal`. */
  canSetInternal?: boolean
  /** Offers a milestone select of the open ones: `v-model:milestone` and `v-model:milestoneScope`. */
  milestones?: Milestone[]
  /** Adds a Cancel link; without it, `cancelable` adds a button that emits `cancel`. */
  cancelHref?: string
  cancelable?: boolean
}>()
const { t } = useT()
const title = defineModel<string>('title', { default: '' })
const body = defineModel<string>('body', { default: '' })
const type = defineModel<string>('type', { default: 'issue' })
const internal = defineModel<boolean>('internal', { default: false })
const milestone = defineModel<number | null>('milestone', { default: null })
/** `organization` when the picked milestone is the organization's. */
const milestoneScope = defineModel<MilestoneScope>('milestoneScope')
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

const fixed = computed(() => !!props.visibility && isInternal({ visibility: props.visibility }))
// A switch that is on stays, and its flag is sent, without `canSetInternal`: the server may refuse.
const toggle = computed(() => !fixed.value && (props.canSetInternal || internal.value))
const team = computed(() => fixed.value || internal.value)
// A draft written as team only stays so when `visibility` turns public.
watch(fixed, (now, was) => {
  if (was && !now && (title.value.trim() || body.value.trim())) internal.value = true
})
const noteId = useId()
const open = computed(() => (props.milestones ?? []).filter((m) => m.state === 'open'))
const picked = computed({
  get: () => {
    if (milestone.value === null) return ''
    const key = milestoneKey(milestone.value, milestoneScope.value)
    return open.value.some((m) => milestoneKey(m.number, m.scope) === key) ? key : ''
  },
  set: (v: string) => {
    const [number, scope] = v ? milestonePick(v) : [null]
    milestone.value = number
    milestoneScope.value = scope
  },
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
  if (toggle.value && internal.value) issue.internal = true
  if (picked.value) {
    const [number, scope] = milestonePick(picked.value)
    issue.milestone = number
    if (scope) issue.milestoneScope = scope
  }
  emit('submit', issue)
}
</script>

<template>
  <form :class="styles.form" data-issue-form novalidate @submit.prevent="submit">
    <header v-if="heading !== ''" :class="styles.header">
      <h1 :class="styles.heading">{{ heading ?? t('issueForm.heading') }}</h1>
    </header>
    <div :class="[styles.box, team && styles.team]">
      <p v-if="team" :id="noteId" :class="styles.notice" role="status" data-internal>
        <PynIcon name="lock" />{{ t('issueForm.internal') }}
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
      <PynSelect
        v-if="open.length"
        v-model="picked"
        :label="t('issueForm.milestoneLabel')"
        :options="[
          { value: '', label: t('issueForm.noMilestone') },
          ...open.map((m) => ({
            value: milestoneKey(m.number, m.scope),
            label: milestoneEntry(m, t),
          })),
        ]"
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
      <PynSwitch
        v-if="toggle"
        v-model="internal"
        :label="t('issueForm.teamOnly')"
        :disabled="busy"
        :aria-describedby="team ? noteId : undefined"
        data-internal-toggle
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
          {{
            busy
              ? t('issueForm.creating')
              : toggle && internal
                ? t('issueForm.createInternal')
                : t('issueForm.create')
          }}
        </button>
      </div>
    </div>
  </form>
</template>

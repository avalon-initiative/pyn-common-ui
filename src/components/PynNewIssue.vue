<script setup lang="ts">
import { computed, nextTick, ref, useId, watch, type Ref } from 'vue'
import PynAvatar from './PynAvatar.vue'
import PynIcon from './PynIcon.vue'
import PynIssueFields from './PynIssueFields.vue'
import PynIssueSide from './PynIssueSide.vue'
import PynMarkdownEditor from './PynMarkdownEditor.vue'
import PynPageColumns from './PynPageColumns.vue'
import PynSwitch from './PynSwitch.vue'
import PynTextField from './PynTextField.vue'
import styles from '../styles/PynNewIssue.module.scss'
import { useT } from '../state/i18n.state'
import { ISSUE_TYPES, isInternal, milestoneKey } from '../state/issue.state'
import { composeIssueBody, initialValues, missingFields } from '../state/issue-form.state'
import type { IssueFormValues, IssueTemplate, NewIssueDraft } from '../types/issue-form.types'
import type { Issue, IssueLabel, IssueTeam, Milestone, MilestoneScope } from '../types/issue.types'
import type { PublicIdentity } from '../types/profile.types'

const props = defineProps<{
  /** The chosen template; null or omitted is a blank issue. */
  template?: IssueTemplate | null
  /** Offers "Choose a different template", which emits `chooseTemplate`. */
  canChooseTemplate?: boolean
  /** The signed-in account. */
  viewer?: PublicIdentity
  /** The repository, for links in previews. */
  owner?: string
  name?: string
  busy?: boolean
  error?: string
  titleMax?: number
  /** Types offered, by default the built-in ones; empty hides the section. */
  types?: readonly string[]
  /** Who will see the new issue; anything but `public` says it is team-only. */
  visibility?: string
  /** Offers the team-only switch, bound to `v-model:internal`. */
  canSetInternal?: boolean
  /** Makes Cancel a link; without it Cancel emits `cancel`. */
  cancelHref?: string
  canAssign?: boolean
  assigneeCandidates?: (string | PublicIdentity)[]
  teamCandidates?: IssueTeam[]
  /** The app searches: emits `searchAssignees` and `assigneeCandidates` holds the matches. */
  assigneeSearchable?: boolean
  assigneeSearchBusy?: boolean
  assigneeSearchError?: string
  canLabel?: boolean
  labels?: IssueLabel[]
  canMilestone?: boolean
  milestones?: Milestone[]
}>()
const title = defineModel<string>('title', { default: '' })
const body = defineModel<string>('body', { default: '' })
/** What a form template's fields hold, by field id. */
const values = defineModel<IssueFormValues>('values', { default: () => ({}) })
const type = defineModel<string>('type', { default: 'issue' })
const internal = defineModel<boolean>('internal', { default: false })
/** Ids of the picked labels. */
const picked = defineModel<number[]>('pickedLabels', { default: () => [] })
const assignees = defineModel<string[]>('assignees', { default: () => [] })
/** Slugs of the assigned teams. */
const teams = defineModel<string[]>('teams', { default: () => [] })
const milestone = defineModel<number | null>('milestone', { default: null })
const milestoneScope = defineModel<MilestoneScope>('milestoneScope')
const createMore = defineModel<boolean>('createMore', { default: false })
const emit = defineEmits<{
  submit: [issue: NewIssueDraft]
  cancel: []
  chooseTemplate: []
  searchAssignees: [query: string]
}>()
const { t } = useT()

const fields = computed(() => props.template?.fields)
const offered = computed(() => props.types ?? ISSUE_TYPES)

// Template defaults replace what the previous template filled in, never what was typed.
let applied: IssueTemplate | null = null
// Form answers of the templates switched away from, by template id.
const answers = new Map<string, IssueFormValues>()
watch(
  () => props.template?.id,
  () => {
    const next = props.template ?? null
    if (!title.value || title.value === applied?.title) title.value = next?.title ?? ''
    if (!body.value || body.value === applied?.body) body.value = next?.body ?? ''
    if (next?.type) type.value = next.type
    else if (type.value === applied?.type) type.value = 'issue'
    if (applied) answers.set(applied.id, values.value)
    // A draft the app restored keeps its answers. Assigned once: a bound model reads back late.
    const kept = next && answers.get(next.id)
    values.value = {
      ...initialValues(next?.fields ?? []),
      ...(kept ?? (applied ? {} : values.value)),
    }
    applied = next
  },
  { immediate: true },
)
// Keeps the template's picks beside the person's own; the lists and rights may arrive late.
function followTemplate<T>(model: Ref<T[]>, wanted: () => T[]) {
  let defaulted: T[] = []
  watch(
    () => JSON.stringify(wanted()),
    () => {
      const next = wanted()
      const own = model.value.filter((v) => !defaulted.includes(v) && !next.includes(v))
      if (next.length || defaulted.length) model.value = [...own, ...next]
      defaulted = next
    },
    { immediate: true },
  )
}
followTemplate(picked, () => {
  const names = (props.canLabel && props.template?.labels) || []
  return (props.labels ?? []).filter((l) => names.includes(l.name)).map((l) => l.id)
})
followTemplate(assignees, () => [...((props.canAssign && props.template?.assignees) || [])])

const fixed = computed(() => !!props.visibility && isInternal({ visibility: props.visibility }))
// A switch that is on stays, and its flag is sent, without `canSetInternal`: the server may refuse.
const toggle = computed(() => !fixed.value && (props.canSetInternal || internal.value))
const team = computed(() => fixed.value || internal.value)
const noteId = useId()
// A draft written as team only stays so when `visibility` turns public.
watch(fixed, (now, was) => {
  if (was && !now && (title.value.trim() || body.value.trim())) internal.value = true
})

const chosenType = computed(() =>
  offered.value.includes(type.value) ? type.value : offered.value[0],
)
const milestoneFound = computed(() => {
  if (milestone.value === null) return null
  const key = milestoneKey(milestone.value, milestoneScope.value)
  return props.milestones?.find((m) => milestoneKey(m.number, m.scope) === key) ?? null
})
const identity = (user: string): PublicIdentity =>
  [props.viewer, ...(props.assigneeCandidates ?? [])].find(
    (c): c is PublicIdentity => typeof c === 'object' && c.user === user,
  ) ?? { user }
// The side column works on an issue; the draft stands in for one.
const draft = computed<Issue>(() => ({
  number: 0,
  title: title.value,
  body: '',
  type: chosenType.value,
  state: 'open',
  visibility: 'public',
  labels: (props.labels ?? []).filter((l) => picked.value.includes(l.id)),
  author: props.viewer ?? { user: '' },
  assignees: assignees.value.map(identity),
  teamAssignees: teams.value.map(
    (slug) => props.teamCandidates?.find((c) => c.slug === slug) ?? { slug, name: slug },
  ),
  milestone: milestoneFound.value,
  commentCount: 0,
  createdAt: '',
  updatedAt: '',
}))
const without = <T,>(list: T[], item: T) => list.filter((v) => v !== item)
function setMilestone(number: number | null, scope?: MilestoneScope) {
  milestone.value = number
  milestoneScope.value = scope
}

const tried = ref(false)
const titleProblem = computed(() =>
  tried.value && !title.value.trim() ? t('newIssue.titleProblem') : '',
)
const missing = computed(() =>
  tried.value && fields.value ? missingFields(fields.value, values.value) : [],
)
const titleField = ref<InstanceType<typeof PynTextField> | null>(null)
const form = ref<InstanceType<typeof PynIssueFields> | null>(null)

async function submit() {
  if (props.busy) return
  tried.value = true
  if (titleProblem.value) return titleField.value?.focus()
  if (missing.value.length) {
    await nextTick()
    return form.value?.focusInvalid()
  }
  const issue: NewIssueDraft = {
    title: title.value.trim(),
    body: fields.value ? composeIssueBody(fields.value, values.value) : body.value,
    createMore: createMore.value,
  }
  if (chosenType.value) issue.type = chosenType.value
  if (toggle.value && internal.value) issue.internal = true
  if (props.canLabel && picked.value.length) issue.labels = [...picked.value]
  if (props.canAssign && assignees.value.length) issue.assignees = [...assignees.value]
  if (props.canAssign && teams.value.length) issue.teamAssignees = [...teams.value]
  if (milestoneFound.value) {
    issue.milestone = milestoneFound.value.number
    if (milestoneFound.value.scope === 'organization') issue.milestoneScope = 'organization'
  }
  emit('submit', issue)
}

defineExpose({
  /** Clears the text for the next issue; the side column's picks stay. */
  reset: async () => {
    tried.value = false
    answers.clear()
    title.value = props.template?.title ?? ''
    body.value = props.template?.body ?? ''
    values.value = initialValues(fields.value ?? [])
    await nextTick()
    titleField.value?.focus()
  },
})
</script>

<template>
  <div :class="styles.page" data-new-issue>
    <header :class="styles.header">
      <PynAvatar
        v-if="viewer"
        :username="viewer.user"
        :name="viewer.display_name"
        :src="viewer.avatar_url"
      />
      <div :class="styles.titles">
        <h1 :class="styles.heading">{{ t('newIssue.heading') }}</h1>
        <p :class="styles.sub">
          <span data-template-name>{{ template?.name ?? t('newIssue.blank') }}</span>
          <template v-if="canChooseTemplate">
            <span aria-hidden="true">·</span>
            <button
              type="button"
              :class="styles.link"
              :disabled="busy"
              data-choose-template
              @click="emit('chooseTemplate')"
            >
              {{ t('newIssue.choose') }}
            </button>
          </template>
        </p>
      </div>
    </header>
    <PynPageColumns :sticky="false" :side-label="t('newIssue.side')">
      <!-- eslint-disable-next-line vuejs-accessibility/no-static-element-interactions -- Ctrl+Enter from any field of the form -->
      <form
        :class="styles.form"
        novalidate
        @submit.prevent="submit"
        @keydown.enter.ctrl.prevent="submit"
        @keydown.enter.meta.prevent="submit"
      >
        <p v-if="team" :id="noteId" :class="styles.notice" role="status" data-internal>
          <PynIcon name="lock" />{{ t('newIssue.internal') }}
        </p>
        <PynTextField
          ref="titleField"
          v-model="title"
          :label="t('newIssue.title')"
          :placeholder="t('newIssue.titlePlaceholder')"
          required
          :maxlength="titleMax ?? 256"
          :counter="false"
          :error="titleProblem"
          :disabled="busy"
        />
        <PynIssueFields
          v-if="fields"
          ref="form"
          v-model="values"
          :fields="fields"
          :missing="missing"
          :disabled="busy"
          :owner="owner"
          :name="name"
        />
        <PynMarkdownEditor
          v-else
          v-model="body"
          :label="t('newIssue.description')"
          :placeholder="t('newIssue.descriptionPlaceholder')"
          :rows="16"
          :disabled="busy"
          :owner="owner"
          :name="name"
        />
        <PynSwitch
          v-if="toggle"
          v-model="internal"
          :label="t('newIssue.teamOnly')"
          :disabled="busy"
          :aria-describedby="team ? noteId : undefined"
          data-internal-toggle
        />
        <p v-if="error" :class="styles.error" role="alert">{{ error }}</p>
        <div :class="styles.actions">
          <label :class="styles.more">
            <input v-model="createMore" type="checkbox" data-create-more />
            {{ t('newIssue.createMore') }}
          </label>
          <a v-if="cancelHref" :href="cancelHref" :class="styles.cancel" data-cancel>{{
            t('newIssue.cancel')
          }}</a>
          <button
            v-else
            type="button"
            :class="styles.cancel"
            :disabled="busy"
            data-cancel
            @click="emit('cancel')"
          >
            {{ t('newIssue.cancel') }}
          </button>
          <button
            type="submit"
            :class="styles.submit"
            :disabled="busy"
            aria-keyshortcuts="Control+Enter Meta+Enter"
            data-submit
          >
            {{
              busy
                ? t('newIssue.creating')
                : toggle && internal
                  ? t('newIssue.createInternal')
                  : t('newIssue.create')
            }}
            <kbd :class="styles.kbd" aria-hidden="true">{{ t('newIssue.shortcut') }}</kbd>
          </button>
        </div>
      </form>
      <template #side>
        <PynIssueSide
          :issue="draft"
          :owner="owner"
          :name="name"
          :viewer="viewer?.user"
          :can-assign="canAssign"
          :assignee-candidates="assigneeCandidates"
          :team-candidates="teamCandidates"
          :assignee-searchable="assigneeSearchable"
          :assignee-search-busy="assigneeSearchBusy"
          :assignee-search-error="assigneeSearchError"
          :can-label="canLabel"
          :labels="labels"
          :types="offered"
          :can-milestone="canMilestone"
          :milestones="milestones"
          @assign="assignees = [...assignees, $event]"
          @unassign="assignees = without(assignees, $event)"
          @assign-team="teams = [...teams, $event]"
          @unassign-team="teams = without(teams, $event)"
          @add-label="picked = [...picked, $event]"
          @remove-label="picked = without(picked, $event)"
          @set-type="type = $event"
          @set-milestone="setMilestone"
          @search-assignees="emit('searchAssignees', $event)"
        >
          <template v-if="$slots.boards" #boards><slot name="boards" /></template>
        </PynIssueSide>
      </template>
    </PynPageColumns>
  </div>
</template>

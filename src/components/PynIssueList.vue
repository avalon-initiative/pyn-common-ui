<script setup lang="ts">
import { computed } from 'vue'
import I18nT from './PynI18nT.vue'
import PynAvatar from './PynAvatar.vue'
import PynFilterList from './PynFilterList.vue'
import PynIcon from './PynIcon.vue'
import PynIssueTypeChip from './PynIssueTypeChip.vue'
import PynLabelChip from './PynLabelChip.vue'
import PynPerson from './PynPerson.vue'
import styles from '../styles/PynIssueList.module.scss'
import { useT } from '../state/i18n.state'
import {
  isInternal,
  issueTone,
  issueToneLabel,
  issueTypeName,
  issueWhen,
} from '../state/issue.state'
import { formatAgo } from '../utils/ago'
import type { FilterListControl } from '../types/filter-list.types'
import type { IssueLabel, IssueState, IssueSummary, MilestoneRef } from '../types/issue.types'

const props = withDefaults(
  defineProps<{
    /** The rows of the current page. */
    issues: IssueSummary[]
    /** Rows across every page for the shown status, label and search. */
    count: number
    counts: { open: number; closed: number }
    status?: IssueState
    /** The repository's labels; without any there is no label select. */
    labels?: IssueLabel[]
    /** Id of the label the list is filtered by. */
    selectedLabel?: number | null
    /** Milestones to filter by; without any there is no milestone select. */
    milestones?: MilestoneRef[]
    /** Number of the milestone the list is filtered by, `none` for issues without one. */
    selectedMilestone?: number | 'none' | null
    /** Types to filter by; without any there is no type select. */
    types?: readonly string[]
    selectedType?: string | null
    /** Further selects, such as sort; each emits `control`. */
    controls?: FilterListControl[]
    page?: number
    pageSize?: number
    loading?: boolean
    error?: string
    /** Treat an empty list as the result of a search or filter. */
    filtered?: boolean
    now?: Date
    /** Link of the New issue button; omitted hides it. */
    newHref?: string
  }>(),
  {
    status: 'open',
    filtered: undefined,
    selectedLabel: null,
    selectedMilestone: null,
    selectedType: null,
  },
)
const query = defineModel<string>('query', { default: '' })
const emit = defineEmits<{
  'update:status': [status: IssueState]
  selectLabel: [id: number | null]
  selectType: [type: string | null]
  selectMilestone: [number: number | 'none' | null]
  control: [id: string, value: string]
  'update:page': [page: number]
}>()

const MAX_ASSIGNEES = 3
const ICON = {
  open: 'issue',
  completed: 'check-circle',
  not_planned: 'issue-skipped',
  duplicate: 'issue-skipped',
  closed: 'check-circle',
} as const
const { t } = useT()
const comments = (n: number) => t('issueList.comments', n)
const assigned = (issue: IssueSummary) =>
  t('issueList.assignedTo', { names: (issue.assignees ?? []).map((a) => a.user).join(', ') })

const allControls = computed<FilterListControl[]>(() => {
  const own: FilterListControl[] = []
  if (props.types?.length)
    own.push({
      id: 'type',
      label: t('issueList.typeFilter'),
      value: props.selectedType ?? '',
      options: [
        { value: '', label: t('issueList.allTypes') },
        ...props.types.map((v) => ({ value: v, label: issueTypeName(v, t) })),
      ],
    })
  if (props.labels?.length)
    own.push({
      id: 'label',
      label: t('issueList.labelFilter'),
      value: String(props.selectedLabel ?? ''),
      options: [
        { value: '', label: t('issueList.allLabels') },
        ...props.labels.map((l) => ({ value: String(l.id), label: l.name })),
      ],
    })
  if (props.milestones?.length)
    own.push({
      id: 'milestone',
      label: t('issueList.milestoneFilter'),
      value: String(props.selectedMilestone ?? ''),
      options: [
        { value: '', label: t('issueList.allMilestones') },
        { value: 'none', label: t('issueList.withoutMilestone') },
        ...props.milestones.map((m) => ({ value: String(m.number), label: m.title })),
      ],
    })
  return [...own, ...(props.controls ?? [])]
})
const isFiltered = computed(
  () =>
    props.filtered ??
    (props.selectedLabel !== null ||
      props.selectedMilestone !== null ||
      props.selectedType !== null ||
      query.value.trim() !== ''),
)
function control(id: string, value: string) {
  if (id === 'label' && props.labels?.length)
    emit('selectLabel', value === '' ? null : Number(value))
  else if (id === 'type' && props.types?.length) emit('selectType', value || null)
  else if (id === 'milestone' && props.milestones?.length)
    emit('selectMilestone', value === 'none' ? value : value === '' ? null : Number(value))
  else emit('control', id, value)
}
</script>

<template>
  <div :class="styles.page">
    <PynFilterList
      v-model:query="query"
      bar="inside"
      :noun="t('issueList.noun')"
      :search-label="t('issueList.searchLabel')"
      :label="t('issueList.label')"
      :count="count"
      :controls="allControls"
      :page="page"
      :page-size="pageSize"
      :loading="loading"
      :error="error"
      :filtered="isFiltered"
      :empty-title="t('issueList.empty.title')"
      :empty-description="t('issueList.empty.description')"
      @control="control"
      @update:page="emit('update:page', $event)"
    >
      <template #tabs>
        <div :class="styles.tabs" role="group" :aria-label="t('issueList.status')">
          <button
            v-for="s in ['open', 'closed'] as const"
            :key="s"
            type="button"
            :class="styles.tab"
            :aria-pressed="status === s"
            :data-status-tab="s"
            @click="emit('update:status', s)"
          >
            <PynIcon :name="s === 'open' ? 'issue' : 'check'" />{{
              s === 'open' ? t('issueList.open') : t('issueList.closed')
            }}
            <span :class="styles.pill">{{ counts[s] }}</span>
          </button>
        </div>
      </template>
      <template v-if="newHref" #actions>
        <a :href="newHref" :class="styles.new">{{ t('issueList.new') }}</a>
      </template>
      <li
        v-for="i in issues"
        :key="i.number"
        :class="styles.row"
        :data-state="issueTone(i)"
        data-issue
      >
        <PynIcon :name="ICON[issueTone(i)]" :class="[styles.icon, styles[issueTone(i)]]" />
        <span :class="styles.hidden">{{ issueToneLabel(issueTone(i), t) }}</span>
        <div :class="styles.main">
          <a v-if="i.href" :href="i.href" :class="styles.title">{{ i.title }}</a>
          <span v-else :class="styles.title">{{ i.title }}</span>
          <PynIssueTypeChip v-if="i.type" :type="i.type" />
          <span
            v-if="isInternal(i)"
            :class="styles.internal"
            :title="t('issueList.internalHint')"
            data-internal
            >{{ t('issueList.internal') }}</span
          >
          <button
            v-for="l in i.labels"
            :key="l.id"
            type="button"
            :class="styles.labelButton"
            :aria-label="t('issueList.filterByLabel', { name: l.name })"
            @click="emit('selectLabel', l.id)"
          >
            <PynLabelChip :name="l.name" :color="l.color" :description="l.description" />
          </button>
          <button
            v-if="i.milestone"
            type="button"
            :class="styles.milestone"
            :aria-label="t('issueList.filterByMilestone', { title: i.milestone.title })"
            data-milestone
            @click="emit('selectMilestone', i.milestone.number)"
          >
            <PynIcon name="milestone" />{{ i.milestone.title }}
          </button>
          <p :class="styles.meta">
            <I18nT keypath="issueList.meta">
              <template #number>#{{ i.number }}</template>
              <template #when>{{
                issueWhen(
                  issueTone(i),
                  formatAgo((i.state === 'closed' && i.closedAt) || i.createdAt, now ?? new Date()),
                  t,
                )
              }}</template>
              <template #author>
                <PynPerson :name="i.author.user" :identity="i.author" :avatar="false" />
              </template>
            </I18nT>
          </p>
        </div>
        <span
          v-if="i.assignees?.length"
          :class="styles.assignees"
          :title="assigned(i)"
          data-assignees
        >
          <PynAvatar
            v-for="a in i.assignees.slice(0, MAX_ASSIGNEES)"
            :key="a.user"
            :username="a.user"
            :name="a.display_name"
            :src="a.avatar_url"
            size="sm"
            aria-hidden="true"
          />
          <span v-if="i.assignees.length > MAX_ASSIGNEES" :class="styles.more" aria-hidden="true"
            >+{{ i.assignees.length - MAX_ASSIGNEES }}</span
          >
          <span :class="styles.hidden">{{ assigned(i) }}</span>
        </span>
        <span v-if="i.commentCount" :class="styles.comments" :title="comments(i.commentCount)">
          <PynIcon name="comment" />{{ i.commentCount }}
          <span :class="styles.hidden">{{ comments(i.commentCount) }}</span>
        </span>
      </li>
    </PynFilterList>
  </div>
</template>

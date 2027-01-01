<script setup lang="ts">
import { computed } from 'vue'
import PynFilterList from './PynFilterList.vue'
import PynIcon from './PynIcon.vue'
import PynIssueRow from './PynIssueRow.vue'
import styles from '../styles/PynIssueList.module.scss'
import { useT } from '../state/i18n.state'
import { issueTypeName, milestoneEntry, milestoneKey, milestonePick } from '../state/issue.state'
import type { FilterListControl } from '../types/filter-list.types'
import type {
  IssueLabel,
  IssueListKind,
  IssueState,
  IssueSummary,
  MilestoneRef,
  MilestoneScope,
} from '../types/issue.types'

const props = withDefaults(
  defineProps<{
    /** The rows of the current page. */
    issues: IssueSummary[]
    /** What the rows are called. */
    kind?: IssueListKind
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
    /** Scope of `selectedMilestone`; absent means `repository`. */
    selectedMilestoneScope?: MilestoneScope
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
    kind: 'issue',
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
  selectMilestone: [number: number | 'none' | null, scope?: 'organization']
  control: [id: string, value: string]
  'update:page': [page: number]
}>()

const { t } = useT()

const words = computed(() =>
  props.kind === 'epic'
    ? {
        noun: t('issueList.epic.noun'),
        searchLabel: t('issueList.epic.searchLabel'),
        label: t('issueList.epic.label'),
        emptyTitle: t('issueList.epic.empty.title'),
        emptyDescription: t('issueList.epic.empty.description'),
        new: t('issueList.epic.new'),
      }
    : {
        noun: t('issueList.noun'),
        searchLabel: t('issueList.searchLabel'),
        label: t('issueList.label'),
        emptyTitle: t('issueList.empty.title'),
        emptyDescription: t('issueList.empty.description'),
        new: t('issueList.new'),
      },
)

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
      value:
        typeof props.selectedMilestone === 'number'
          ? milestoneKey(props.selectedMilestone, props.selectedMilestoneScope)
          : (props.selectedMilestone ?? ''),
      options: [
        { value: '', label: t('issueList.allMilestones') },
        { value: 'none', label: t('issueList.withoutMilestone') },
        ...props.milestones.map((m) => ({
          value: milestoneKey(m.number, m.scope),
          label: milestoneEntry(m, t),
        })),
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
function selectMilestone(number: number, scope?: 'organization') {
  if (scope) emit('selectMilestone', number, scope)
  else emit('selectMilestone', number)
}
function control(id: string, value: string) {
  if (id === 'label' && props.labels?.length)
    emit('selectLabel', value === '' ? null : Number(value))
  else if (id === 'type' && props.types?.length) emit('selectType', value || null)
  else if (id === 'milestone' && props.milestones?.length) {
    if (value === 'none' || value === '') emit('selectMilestone', value === '' ? null : value)
    else selectMilestone(...milestonePick(value))
  } else emit('control', id, value)
}
</script>

<template>
  <div :class="styles.page">
    <PynFilterList
      v-model:query="query"
      bar="inside"
      :noun="words.noun"
      :search-label="words.searchLabel"
      :label="words.label"
      :count="count"
      :controls="allControls"
      :page="page"
      :page-size="pageSize"
      :loading="loading"
      :error="error"
      :filtered="isFiltered"
      :empty-title="words.emptyTitle"
      :empty-description="words.emptyDescription"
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
        <a :href="newHref" :class="styles.new">{{ words.new }}</a>
      </template>
      <PynIssueRow
        v-for="i in issues"
        :key="i.number"
        :issue="i"
        :now="now"
        :kind="kind"
        @select-label="emit('selectLabel', $event)"
        @select-milestone="selectMilestone"
      />
    </PynFilterList>
  </div>
</template>

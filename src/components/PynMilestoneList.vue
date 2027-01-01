<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import PynConfirmDialog from './PynConfirmDialog.vue'
import PynEmptyState from './PynEmptyState.vue'
import PynIcon from './PynIcon.vue'
import PynLoading from './PynLoading.vue'
import PynLoadMore from './PynLoadMore.vue'
import PynMilestoneForm from './PynMilestoneForm.vue'
import styles from '../styles/PynMilestoneList.module.scss'
import { useT } from '../state/i18n.state'
import { isOverdue, milestoneDue, percentDone } from '../state/issue.state'
import type { IssueState, Milestone, NewMilestone } from '../types/issue.types'

const props = withDefaults(
  defineProps<{
    /** The milestones of the shown status. */
    milestones: Milestone[]
    counts: { open: number; closed: number }
    status?: IssueState
    /** Offers New milestone, Edit, Close, Reopen and Delete. */
    canEdit?: boolean
    loading?: boolean
    /** Why the list could not be loaded. */
    error?: string
    /** Shows Load more, which emits `more`. */
    hasMore?: boolean
    loadingMore?: boolean
    /** A create, update, state change or delete is running. */
    busy?: boolean
    saveError?: string
    titleError?: string
    descriptionError?: string
    dueError?: string
    /** Why a close or reopen failed. */
    stateError?: string
    deleteError?: string
    /** Text under an empty list; the default speaks of the repository. */
    emptyDescription?: string
    now?: Date
  }>(),
  { status: 'open' },
)
/** The number of the milestone whose form is open, `new` for a new one; closes once the save shows. */
const editing = defineModel<number | 'new' | null>('editing', { default: null })
const emit = defineEmits<{
  'update:status': [status: IssueState]
  create: [milestone: NewMilestone]
  update: [milestone: NewMilestone & { number: number }]
  close: [number: number]
  reopen: [number: number]
  delete: [number: number]
  more: []
  /** The open form has unsaved changes. */
  dirty: [dirty: boolean]
}>()
const { t } = useT()

const submitted = ref(false)
/** What a successful save changes: a new milestone raises the count, an edit changes its text or date. */
const saved = computed(() => {
  if (editing.value === 'new') return String(props.counts.open + props.counts.closed)
  const m = props.milestones.find((m) => m.number === editing.value)
  return m && JSON.stringify([m.title, m.description, m.dueOn ?? null])
})
watch(
  () => [editing.value, saved.value] as const,
  ([id, now], [was, before]) => {
    if (id !== was) submitted.value = false
    else if (submitted.value && now !== before) editing.value = null
  },
)

const root = ref<HTMLElement | null>(null)
watch(editing, async (to, from) => {
  if (to !== null || from === null) return
  await nextTick()
  const opener = from === 'new' ? '[data-new-milestone]' : `[data-edit="${from}"]`
  root.value?.querySelector<HTMLElement>(opener)?.focus()
})

function create(milestone: NewMilestone) {
  submitted.value = true
  emit('create', milestone)
}
function update(old: Milestone, milestone: NewMilestone) {
  const same =
    milestone.title === old.title &&
    milestone.description === old.description &&
    milestone.dueOn === (old.dueOn ?? null)
  if (same) {
    editing.value = null
    return
  }
  submitted.value = true
  emit('update', { number: old.number, ...milestone })
}

const deletingNumber = ref<number | null>(null)
const deleting = computed(() => props.milestones.find((m) => m.number === deletingNumber.value))
// `deleteError` belongs to a delete confirmed in the dialog that is open.
const confirmed = ref(false)
function askDelete(number: number) {
  deletingNumber.value = number
  confirmed.value = false
}
function confirmDelete(number: number) {
  confirmed.value = true
  emit('delete', number)
}

const percent = (m: Milestone) => percentDone(m.closedCount, m.openCount + m.closedCount)
const due = (m: Milestone) => milestoneDue(m, props.now ?? new Date(), t)
</script>

<template>
  <div ref="root" :class="styles.page">
    <div v-if="canEdit" :class="styles.toolbar">
      <button
        type="button"
        :class="styles.new"
        :disabled="editing === 'new'"
        data-new-milestone
        @click="editing = 'new'"
      >
        {{ t('milestoneList.new') }}
      </button>
    </div>
    <div v-if="canEdit && editing === 'new'" :class="styles.newBox">
      <PynMilestoneForm
        :submit-label="t('milestoneList.create')"
        :busy="busy"
        :error="saveError"
        :title-error="titleError"
        :description-error="descriptionError"
        :due-error="dueError"
        @save="create"
        @dirty="emit('dirty', $event)"
        @cancel="editing = null"
      />
    </div>
    <p v-if="stateError" :class="styles.error" role="alert">{{ stateError }}</p>
    <div :class="styles.box">
      <div :class="styles.tabs" role="group" :aria-label="t('milestoneList.status')">
        <button
          v-for="s in ['open', 'closed'] as const"
          :key="s"
          type="button"
          :class="styles.tab"
          :aria-pressed="status === s"
          :data-status-tab="s"
          @click="emit('update:status', s)"
        >
          <PynIcon :name="s === 'open' ? 'milestone' : 'check'" />{{
            s === 'open' ? t('milestoneList.open') : t('milestoneList.closed')
          }}
          <span :class="styles.pill">{{ counts[s] }}</span>
        </button>
      </div>
      <PynLoading v-if="loading" variant="block" :class="styles.state" />
      <p v-else-if="error" :class="[styles.error, styles.state]" role="alert">{{ error }}</p>
      <PynEmptyState
        v-else-if="!milestones.length"
        compact
        kind="empty"
        icon="milestone"
        :heading-level="2"
        :title="status === 'open' ? t('milestoneList.empty.open') : t('milestoneList.empty.closed')"
        :description="emptyDescription ?? t('milestoneList.empty.description')"
      />
      <ul v-else :class="styles.rows" :aria-label="t('milestoneList.label')">
        <li v-for="m in milestones" :key="m.number" :class="styles.row" data-milestone>
          <PynMilestoneForm
            v-if="canEdit && editing === m.number"
            :class="styles.editor"
            :milestone="m"
            :submit-label="t('milestoneList.save')"
            :busy="busy"
            :error="saveError"
            :title-error="titleError"
            :description-error="descriptionError"
            :due-error="dueError"
            @save="update(m, $event)"
            @dirty="emit('dirty', $event)"
            @cancel="editing = null"
          />
          <template v-else>
            <div :class="styles.about">
              <h2 :class="styles.title">
                <a v-if="m.href" :href="m.href">{{ m.title }}</a>
                <template v-else>{{ m.title }}</template>
              </h2>
              <p :class="[styles.due, isOverdue(m, now ?? new Date()) && styles.late]" data-due>
                <PynIcon name="calendar" />{{ due(m) }}
              </p>
              <p v-if="m.description" :class="styles.description">{{ m.description }}</p>
            </div>
            <div :class="styles.status">
              <span :class="styles.track" aria-hidden="true"
                ><span :class="styles.fill" :style="{ width: `${percent(m)}%` }"
              /></span>
              <p :class="styles.numbers" data-numbers>
                <strong>{{ t('milestoneList.complete', { percent: percent(m) }) }}</strong>
                <span>{{ t('milestoneList.openCount', { count: m.openCount }) }}</span>
                <span>{{ t('milestoneList.closedCount', { count: m.closedCount }) }}</span>
              </p>
              <div v-if="canEdit" :class="styles.actions">
                <button
                  type="button"
                  :class="styles.action"
                  :aria-label="t('milestoneList.editNamed', { title: m.title })"
                  :data-edit="m.number"
                  @click="editing = m.number"
                >
                  {{ t('milestoneList.edit') }}
                </button>
                <button
                  v-if="m.state === 'open'"
                  type="button"
                  :class="styles.action"
                  :disabled="busy"
                  :aria-label="t('milestoneList.closeNamed', { title: m.title })"
                  data-close
                  @click="emit('close', m.number)"
                >
                  {{ t('milestoneList.close') }}
                </button>
                <button
                  v-else
                  type="button"
                  :class="styles.action"
                  :disabled="busy"
                  :aria-label="t('milestoneList.reopenNamed', { title: m.title })"
                  data-reopen
                  @click="emit('reopen', m.number)"
                >
                  {{ t('milestoneList.reopen') }}
                </button>
                <button
                  type="button"
                  :class="styles.danger"
                  :aria-label="t('milestoneList.deleteNamed', { title: m.title })"
                  data-delete
                  @click="askDelete(m.number)"
                >
                  {{ t('milestoneList.delete') }}
                </button>
              </div>
            </div>
          </template>
        </li>
      </ul>
      <PynLoadMore v-if="hasMore && !loading && !error" :busy="loadingMore" @more="emit('more')" />
    </div>
    <PynConfirmDialog
      :open="!!canEdit && !!deleting"
      :title="t('milestoneList.confirm.title')"
      :confirm-label="t('milestoneList.confirm.action')"
      :cancel-label="t('milestoneList.confirm.cancel')"
      danger
      :busy="busy"
      :error="confirmed ? deleteError : undefined"
      @confirm="deleting && confirmDelete(deleting.number)"
      @close="deletingNumber = null"
    >
      {{ t('milestoneList.confirm.body', { title: deleting?.title ?? '' }) }}
    </PynConfirmDialog>
  </div>
</template>

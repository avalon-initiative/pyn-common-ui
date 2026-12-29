<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import I18nT from './PynI18nT.vue'
import PynCommentForm from './PynCommentForm.vue'
import PynEditableTitle from './PynEditableTitle.vue'
import PynIssueSide from './PynIssueSide.vue'
import PynIssueStateButton from './PynIssueStateButton.vue'
import PynIssueStateChip from './PynIssueStateChip.vue'
import PynIssueTimeline from './PynIssueTimeline.vue'
import PynIssueTypeChip from './PynIssueTypeChip.vue'
import PynPageColumns from './PynPageColumns.vue'
import PynPerson from './PynPerson.vue'
import PynSubIssues from './PynSubIssues.vue'
import styles from '../styles/PynIssuePage.module.scss'
import { useT } from '../state/i18n.state'
import { isInternal, isIssueComment, issueRefText } from '../state/issue.state'
import { formatAgo } from '../utils/ago'
import type {
  Issue,
  IssueLabel,
  IssueRef,
  IssueStateReason,
  IssueTimelineEntry,
  Milestone,
  SubIssue,
  SubIssueMove,
} from '../types/issue.types'
import type { CommentOrder } from '../types/pull-request.types'

const DESCRIPTION = 'description'

const props = defineProps<{
  issue: Issue
  owner: string
  name: string
  now?: Date
  /** Comments and events after the description, oldest first. */
  timeline?: IssueTimelineEntry[]
  order?: CommentOrder
  /** Entries are missing before `timeline[moreAt]` (default: the end); emits `more`. */
  hasMore?: boolean
  moreAt?: number
  hiddenCount?: number
  loadingMore?: boolean
  /** The title and description may be edited. */
  editable?: boolean
  /** Ids of the comments the viewer may edit. */
  editableComments?: string[]
  titleSaving?: boolean
  titleError?: string
  /** A description or comment edit being saved, and why it failed. */
  editSaving?: boolean
  editError?: string
  canComment?: boolean
  commentSaving?: boolean
  commentError?: string
  canClose?: boolean
  canReopen?: boolean
  stateSaving?: boolean
  stateError?: string
  canAssign?: boolean
  assigneeCandidates?: string[]
  assigneesBusy?: boolean
  assigneesError?: string
  canLabel?: boolean
  labels?: IssueLabel[]
  labelsBusy?: boolean
  labelsError?: string
  canMilestone?: boolean
  milestones?: Milestone[]
  milestoneBusy?: boolean
  milestoneError?: string
  /** The sub-issues the viewer may see, in order. */
  subIssues?: SubIssue[]
  /** Offers adding an existing issue, removing and reordering. */
  canEditSubIssues?: boolean
  canCreateSubIssue?: boolean
  subIssuesBusy?: boolean
  subIssuesError?: string
}>()
/** The new comment's text; the app clears it once it is posted. */
const comment = defineModel<string>('comment', { default: '' })
const editingTitle = defineModel<boolean>('editingTitle', { default: false })
const titleDraft = defineModel<string>('titleDraft', { default: '' })
/** The comment being edited, `description` for the description, and its text. */
const editingId = defineModel<string | null>('editingId', { default: null })
const editDraft = defineModel<string>('editDraft', { default: '' })
const addingSubIssue = defineModel<boolean>('addingSubIssue', { default: false })
/** The typed issue to add; the app clears it once it is added. */
const subIssueReference = defineModel<string>('subIssueReference', { default: '' })
const emit = defineEmits<{
  editTitle: []
  saveTitle: [title: string]
  saveBody: [body: string]
  saveComment: [{ id: string; body: string }]
  submitComment: [body: string]
  /** `body` is the comment to post with it, empty for none. */
  close: [{ reason: IssueStateReason; body: string }]
  reopen: [body: string]
  assign: [user: string]
  unassign: [user: string]
  addLabel: [id: number]
  removeLabel: [id: number]
  setMilestone: [number: number | null]
  addSubIssue: [ref: IssueRef]
  removeSubIssue: [ref: IssueRef]
  moveSubIssue: [move: SubIssueMove]
  createSubIssue: []
  more: []
}>()

const { t } = useT()
const showSubIssues = computed(
  () => !!props.subIssues?.length || props.canEditSubIssues || props.canCreateSubIssue,
)
const reason = ref<IssueStateReason>('completed')
const canChangeState = computed(() =>
  props.issue.state === 'open' ? props.canClose : props.canReopen,
)

const entries = computed<IssueTimelineEntry[]>(() => [
  {
    id: DESCRIPTION,
    author: props.issue.author,
    body: props.issue.body,
    createdAt: props.issue.createdAt,
    visibility: props.issue.visibility,
  },
  ...(props.timeline ?? []),
])
const editableIds = computed(() => [
  ...(props.editable ? [DESCRIPTION] : []),
  ...(props.editableComments ?? []),
])
const bodyOf = (id: string | null) =>
  entries.value.filter(isIssueComment).find((c) => c.id === id)?.body
function edit(id: string) {
  editDraft.value = bodyOf(id) ?? ''
  editingId.value = id
}
function save(body: string) {
  const id = editingId.value
  if (id === null) return
  if (body === bodyOf(id)) editingId.value = null
  else if (id === DESCRIPTION) emit('saveBody', body)
  else emit('saveComment', { id, body })
}
// The editor closes when the saved text arrives.
watch(
  () => [editingId.value, bodyOf(editingId.value)] as const,
  ([id, body], [was, before]) => {
    if (id !== null && id === was && body !== before) editingId.value = null
  },
)
</script>

<template>
  <div :class="styles.page" :data-state="issue.state">
    <div v-if="$slots.notices" :class="styles.notices"><slot name="notices" /></div>
    <header :class="styles.header">
      <PynEditableTitle
        v-model:editing="editingTitle"
        v-model:draft="titleDraft"
        :title="issue.title"
        :editable="editable"
        :saving="titleSaving"
        :error="titleError"
        @edit-title="emit('editTitle')"
        @save-title="emit('saveTitle', $event)"
      >
        <template #suffix
          ><span :class="styles.number">#{{ issue.number }}</span></template
        >
      </PynEditableTitle>
      <p v-if="issue.parent" :class="styles.parent" data-parent>
        <I18nT keypath="issuePage.parent">
          <template #parent>
            <component
              :is="issue.parent.href ? 'a' : 'span'"
              :href="issue.parent.href"
              :class="styles.parentLink"
              >{{ issueRefText(issue.parent, owner, name) }} {{ issue.parent.title }}</component
            >
          </template>
        </I18nT>
      </p>
      <div :class="styles.meta">
        <PynIssueStateChip :state="issue.state" :reason="issue.stateReason" />
        <PynIssueTypeChip v-if="issue.type" :type="issue.type" />
        <span
          v-if="isInternal(issue)"
          :class="styles.internal"
          :title="t('issueList.internalHint')"
          data-internal
          >{{ t('issueList.internal') }}</span
        >
        <span>
          <I18nT keypath="issuePage.opened">
            <template #author
              ><strong><PynPerson :name="issue.author.user" :identity="issue.author" /></strong
            ></template>
            <template #ago>{{ formatAgo(issue.createdAt, now ?? new Date()) }}</template>
          </I18nT>
        </span>
        <span data-comment-count>· {{ t('issuePage.comments', issue.commentCount) }}</span>
      </div>
    </header>
    <PynPageColumns :side-label="t('issuePage.details')">
      <div :class="styles.main">
        <PynIssueTimeline
          :entries="entries"
          :owner="owner"
          :name="name"
          :now="now"
          :order="order"
          pin-first
          :editable-ids="editableIds"
          :editing-id="editingId"
          :has-more="hasMore"
          :more-at="moreAt === undefined ? undefined : moreAt + 1"
          :hidden-count="hiddenCount"
          :busy="loadingMore"
          @edit="edit"
          @more="emit('more')"
        >
          <template v-if="showSubIssues" #pinned>
            <PynSubIssues
              v-model:adding="addingSubIssue"
              v-model:reference="subIssueReference"
              :items="subIssues ?? []"
              :owner="owner"
              :name="name"
              :can-edit="canEditSubIssues"
              :can-create="canCreateSubIssue"
              :busy="subIssuesBusy"
              :error="subIssuesError"
              @add="emit('addSubIssue', $event)"
              @remove="emit('removeSubIssue', $event)"
              @move="emit('moveSubIssue', $event)"
              @create="emit('createSubIssue')"
            />
          </template>
          <template #editor>
            <PynCommentForm
              v-model="editDraft"
              :label="
                editingId === DESCRIPTION
                  ? t('issuePage.description.label')
                  : t('issuePage.comment.label')
              "
              :placeholder="
                editingId === DESCRIPTION ? t('issuePage.description.placeholder') : undefined
              "
              :submit-label="t('issuePage.description.save')"
              :rows="8"
              :allow-empty="editingId === DESCRIPTION"
              cancelable
              :busy="editSaving"
              :error="editError"
              @submit="save"
              @cancel="editingId = null"
            />
          </template>
        </PynIssueTimeline>
        <PynCommentForm
          v-if="canComment"
          v-model="comment"
          :heading="t('issuePage.comment.heading')"
          :help="isInternal(issue) ? t('issuePage.comment.internalHelp') : undefined"
          :busy="commentSaving || stateSaving"
          :error="commentError || stateError"
          data-new-comment
          @submit="emit('submitComment', $event)"
        >
          <template v-if="canChangeState" #actions="{ body, disabled }">
            <PynIssueStateButton
              v-model:reason="reason"
              :state="issue.state"
              :commenting="!!body.trim()"
              :disabled="disabled"
              @close="emit('close', { reason: $event, body: body.trim() ? body : '' })"
              @reopen="emit('reopen', body.trim() ? body : '')"
            />
          </template>
        </PynCommentForm>
        <div v-else-if="canChangeState" :class="styles.state">
          <p v-if="stateError" :class="styles.error" role="alert">{{ stateError }}</p>
          <PynIssueStateButton
            v-model:reason="reason"
            :state="issue.state"
            :disabled="stateSaving"
            @close="emit('close', { reason: $event, body: '' })"
            @reopen="emit('reopen', '')"
          />
        </div>
        <slot name="comment" />
      </div>
      <template #side>
        <PynIssueSide
          :issue="issue"
          :can-assign="canAssign"
          :assignee-candidates="assigneeCandidates"
          :assignees-busy="assigneesBusy"
          :assignees-error="assigneesError"
          :can-label="canLabel"
          :labels="labels"
          :labels-busy="labelsBusy"
          :labels-error="labelsError"
          :can-milestone="canMilestone"
          :milestones="milestones"
          :milestone-busy="milestoneBusy"
          :milestone-error="milestoneError"
          @set-milestone="emit('setMilestone', $event)"
          @assign="emit('assign', $event)"
          @unassign="emit('unassign', $event)"
          @add-label="emit('addLabel', $event)"
          @remove-label="emit('removeLabel', $event)"
        />
        <slot name="side" />
      </template>
    </PynPageColumns>
  </div>
</template>

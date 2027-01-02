<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import I18nT from './PynI18nT.vue'
import PynCommentForm from './PynCommentForm.vue'
import PynConfirmDialog from './PynConfirmDialog.vue'
import PynIcon from './PynIcon.vue'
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
  IssueTeam,
  IssueTimelineEntry,
  Milestone,
  SubIssue,
  SubIssueMove,
} from '../types/issue.types'
import type { CommentOrder } from '../types/pull-request.types'
import type { PublicIdentity } from '../types/profile.types'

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
  /** Ids of the comments the viewer may delete; deleting is confirmed first. */
  deletableComments?: string[]
  commentDeleting?: boolean
  commentDeleteError?: string
  canComment?: boolean
  /** Offers the team-only switch on a new comment; needs a role in the repository. */
  canPostInternal?: boolean
  /** Offers making the issue team only or visible to everyone; needs triage. */
  canSetInternal?: boolean
  internalBusy?: boolean
  internalError?: string
  commentSaving?: boolean
  commentError?: string
  canClose?: boolean
  canReopen?: boolean
  stateSaving?: boolean
  stateError?: string
  canAssign?: boolean
  /** Accounts that may be assigned. */
  assigneeCandidates?: (string | PublicIdentity)[]
  /** Teams that may be assigned. */
  teamCandidates?: IssueTeam[]
  /** The app searches: emits `searchAssignees` and `assigneeCandidates` holds the matches. */
  assigneeSearchable?: boolean
  assigneeSearchBusy?: boolean
  assigneeSearchError?: string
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
/** The new comment is team only; kept until the app changes it. */
const commentInternal = defineModel<boolean>('commentInternal', { default: false })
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
  /** `internal` is passed only for a team-only comment, here and on close and reopen. */
  submitComment: [body: string, internal?: boolean]
  /** `body` is the comment to post with it, empty for none. */
  close: [{ reason: IssueStateReason; body: string; internal?: boolean }]
  reopen: [body: string, internal?: boolean]
  deleteComment: [id: string]
  setInternal: [internal: boolean]
  searchAssignees: [query: string]
  assign: [user: string]
  unassign: [user: string]
  assignTeam: [slug: string]
  unassignTeam: [slug: string]
  addLabel: [id: number]
  removeLabel: [id: number]
  setMilestone: [number: number | null, scope?: 'organization']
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

// A switch that is on stays, and its flag is sent, without `canPostInternal`: the server may refuse.
const toggleInternal = computed(
  () => !isInternal(props.issue) && (props.canPostInternal || commentInternal.value),
)
const teamComment = computed(() => toggleInternal.value && commentInternal.value)
// A draft written while the issue was team only stays so when the issue turns public.
watch(
  () => isInternal(props.issue),
  (team, was) => {
    if (was && !team && comment.value.trim()) commentInternal.value = true
  },
)
const flag = (body: string): [true] | [] => (teamComment.value && body ? [true] : [])
const written = (body: string) => (body.trim() ? body : '')
function close(chosen: IssueStateReason, text: string) {
  const body = written(text)
  emit('close', { reason: chosen, body, ...(flag(body)[0] ? { internal: true } : {}) })
}
function setMilestone(number: number | null, scope?: 'organization') {
  if (scope) emit('setMilestone', number, scope)
  else emit('setMilestone', number)
}
function reopen(text: string) {
  const body = written(text)
  emit('reopen', body, ...flag(body))
}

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
const main = ref<HTMLElement | null>(null)
const deletingId = ref<string | null>(null)
// `commentDeleteError` belongs to a delete confirmed in the dialog that is open.
const confirmed = ref(false)
function askDelete(id: string) {
  deletingId.value = id
  confirmed.value = false
}
function confirmDelete() {
  if (deletingId.value === null) return
  confirmed.value = true
  emit('deleteComment', deletingId.value)
}
// The dialog closes when the comment is gone; its opener went with it, so focus moves to the column.
watch(
  () => deletingId.value !== null && bodyOf(deletingId.value) === undefined,
  async (gone) => {
    if (!gone) return
    deletingId.value = null
    await nextTick()
    await nextTick()
    main.value?.focus()
  },
)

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
      <p v-if="isInternal(issue)" :class="styles.team" data-team-notice>
        <PynIcon name="lock" />{{ t('issuePage.teamOnly') }}
      </p>
    </header>
    <PynPageColumns :side-label="t('issuePage.details')">
      <div ref="main" :class="styles.main" tabindex="-1">
        <PynIssueTimeline
          :entries="entries"
          :owner="owner"
          :name="name"
          :now="now"
          :order="order"
          pin-first
          :editable-ids="editableIds"
          :editing-id="editingId"
          :deletable-ids="deletableComments"
          :has-more="hasMore"
          :more-at="moreAt === undefined ? undefined : moreAt + 1"
          :hidden-count="hiddenCount"
          :busy="loadingMore"
          @edit="edit"
          @delete="askDelete"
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
              :owner="owner"
              :name="name"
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
          :owner="owner"
          :name="name"
          v-model="comment"
          v-model:internal="commentInternal"
          :internal-toggle="toggleInternal"
          :heading="t('issuePage.comment.heading')"
          :help="isInternal(issue) ? t('issuePage.comment.internalHelp') : undefined"
          :busy="commentSaving || stateSaving"
          :error="commentError || stateError"
          data-new-comment
          @submit="emit('submitComment', $event, ...flag($event))"
        >
          <template v-if="canChangeState" #actions="{ body, disabled }">
            <PynIssueStateButton
              v-model:reason="reason"
              :state="issue.state"
              :commenting="!!body.trim()"
              :disabled="disabled"
              @close="close($event, body)"
              @reopen="reopen(body)"
            />
          </template>
        </PynCommentForm>
        <div v-else-if="canChangeState" :class="styles.state">
          <p v-if="stateError" :class="styles.error" role="alert">{{ stateError }}</p>
          <PynIssueStateButton
            v-model:reason="reason"
            :state="issue.state"
            :disabled="stateSaving"
            @close="close($event, '')"
            @reopen="reopen('')"
          />
        </div>
        <slot name="comment" />
      </div>
      <template #side>
        <PynIssueSide
          :issue="issue"
          :owner="owner"
          :name="name"
          :can-assign="canAssign"
          :assignee-candidates="assigneeCandidates"
          :team-candidates="teamCandidates"
          :assignees-busy="assigneesBusy"
          :assignees-error="assigneesError"
          :assignee-searchable="assigneeSearchable"
          :assignee-search-busy="assigneeSearchBusy"
          :assignee-search-error="assigneeSearchError"
          :can-set-internal="canSetInternal"
          :internal-busy="internalBusy"
          :internal-error="internalError"
          @search-assignees="emit('searchAssignees', $event)"
          @set-internal="emit('setInternal', $event)"
          :can-label="canLabel"
          :labels="labels"
          :labels-busy="labelsBusy"
          :labels-error="labelsError"
          :can-milestone="canMilestone"
          :milestones="milestones"
          :milestone-busy="milestoneBusy"
          :milestone-error="milestoneError"
          @set-milestone="setMilestone"
          @assign="emit('assign', $event)"
          @unassign="emit('unassign', $event)"
          @assign-team="emit('assignTeam', $event)"
          @unassign-team="emit('unassignTeam', $event)"
          @add-label="emit('addLabel', $event)"
          @remove-label="emit('removeLabel', $event)"
        />
        <slot name="side" />
      </template>
    </PynPageColumns>
    <PynConfirmDialog
      :open="deletingId !== null"
      :title="t('issuePage.deleteComment.title')"
      :confirm-label="t('issuePage.deleteComment.action')"
      :cancel-label="t('issuePage.deleteComment.cancel')"
      danger
      :busy="commentDeleting"
      :error="confirmed ? commentDeleteError : undefined"
      @confirm="confirmDelete"
      @close="deletingId = null"
    >
      {{ t('issuePage.deleteComment.body') }}
    </PynConfirmDialog>
  </div>
</template>

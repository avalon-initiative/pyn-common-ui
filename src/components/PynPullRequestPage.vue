<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import PynCommentForm from './PynCommentForm.vue'
import PynDiffView from './PynDiffView.vue'
import PynEmptyState from './PynEmptyState.vue'
import PynMergeBox from './PynMergeBox.vue'
import PynPageColumns from './PynPageColumns.vue'
import PynPullCommits from './PynPullCommits.vue'
import PynPullRequestBar from './PynPullRequestBar.vue'
import PynPullRequestHeader from './PynPullRequestHeader.vue'
import PynPullSide from './PynPullSide.vue'
import PynPullReviews from './PynPullReviews.vue'
import PynPullTimeline from './PynPullTimeline.vue'
import PynReviewForm from './PynReviewForm.vue'
import PynTabs from './PynTabs.vue'
import styles from '../styles/PynPullRequestPage.module.scss'
import { useT } from '../state/i18n.state'
import { pullTabs } from '../state/pull-request.state'
import { threadContext } from '../state/review.state'
import type { DiffExpand, DiffFile, DiffLayout, DiffLineRef } from '../types/diff.types'
import type {
  CommentOrder,
  DiffDiscussion,
  PullCommit,
  PullLineComment,
  PullEvent,
  PullMergeMethod,
  PullRequest,
  PullReviewSubmit,
  PullReviewVerdict,
  PullTab,
} from '../types/pull-request.types'

const props = withDefaults(
  defineProps<{
    pull: PullRequest
    tab?: PullTab
    /** The pull request's own path, e.g. `/acme/game/pulls/12`; the tabs append to it. */
    basePath: string
    owner: string
    name: string
    me?: string
    now?: Date
    commits?: PullCommit[]
    /** Comments and state changes after the description, oldest first. */
    events?: PullEvent[]
    /** Events are missing; see `PynPullTimeline`'s `hasMore`. Emits `moreEvents`. */
    hasMoreEvents?: boolean
    /** The missing events go before `events[eventsMoreAt]`; defaults to the end. */
    eventsMoreAt?: number
    hiddenEvents?: number
    eventsBusy?: boolean
    files?: DiffFile[]
    viewed?: string[]
    filesLoading?: boolean
    filesError?: string
    /** Adds edit buttons to the title and the description; they emit `saveTitle` and `saveBody`. */
    editable?: boolean
    titleSaving?: boolean
    titleError?: string
    bodySaving?: boolean
    bodyError?: string
    canMerge?: boolean
    /** Offers "Ready for review" on a draft; defaults to `canMerge`. */
    canMarkReady?: boolean
    /** Offers Force unlock on the locks that block the merge; see `PynMergeBox`. */
    canForceUnlock?: boolean
    unlockBusy?: boolean
    unlockError?: string
    canManage?: boolean
    merging?: boolean
    mergeError?: string
    /** Merge box confirm step, branch cleanup and conflict help; see `PynMergeBox`. */
    mergeMessage?: string
    messageEditable?: boolean
    canDeleteBranch?: boolean
    branchDeleted?: boolean
    branchBusy?: boolean
    branchError?: string
    policyHref?: string
    /** Line comment threads on Files changed; see `PynDiffFile`. */
    discussion?: DiffDiscussion
    /** How the conversation and the line threads list comments; the description stays on top. */
    order?: CommentOrder
    /** Shows "Review changes" on an open pull request. */
    canReview?: boolean
    /** Offers Approve and Request changes in the review form. */
    canApprove?: boolean
    /** Why Approve and Request changes are off. */
    approveNote?: string
    reviewBusy?: boolean
    reviewError?: string
    /** Offers Dismiss on approvals and requests for changes. */
    canDismissReviews?: boolean
    dismissBusy?: boolean
    dismissError?: string
    /** Adds the reviewer menu to the sidebar. */
    canRequestReviewers?: boolean
    reviewerCandidates?: string[]
    reviewersBusy?: boolean
    reviewersError?: string
    /** Searchable reviewer menu; see `PynPullSide`. */
    reviewerSearchable?: boolean
    reviewerSearchBusy?: boolean
    reviewerSearchError?: string
    reviewerHasMore?: boolean
    reviewerLoadingMore?: boolean
  }>(),
  { tab: 'overview', canMerge: true, canMarkReady: undefined },
)
const method = defineModel<PullMergeMethod>('method', { default: 'allow' })
const layout = defineModel<DiffLayout>('layout', { default: 'unified' })
const filter = defineModel<string>('filter', { default: '' })
/** The review form is open; the app closes it after a successful submit. */
const reviewing = defineModel<boolean>('reviewing', { default: false })
/** The review whose dismiss dialog is open. */
const dismissing = defineModel<number | null>('dismissing', { default: null })
/** Text typed and not sent yet. An app that binds these can ask before dropping it; unbound they still survive a change of tab. */
const editingTitle = defineModel<boolean>('editingTitle', { default: false })
const titleDraft = defineModel<string>('titleDraft', { default: '' })
const reviewBody = defineModel<string>('reviewBody', { default: '' })
const reviewVerdict = defineModel<PullReviewVerdict>('reviewVerdict', { default: 'comment' })
const dismissMessage = defineModel<string>('dismissMessage', { default: '' })
const replyDraft = defineModel<string>('replyDraft', { default: '' })
const emit = defineEmits<{
  merge: [method: PullMergeMethod, message?: string]
  deleteBranch: []
  restoreBranch: []
  ready: []
  forceUnlock: [{ path: string; reason: string }]
  forceUnlockAll: [{ paths: string[]; reason: string }]
  /** Asks for the events that follow `events[eventsMoreAt - 1]`, oldest first. */
  moreEvents: []
  reopen: []
  editTitle: []
  saveTitle: [title: string]
  saveBody: [body: string]
  expand: [DiffExpand]
  'update:viewed': [paths: string[]]
  review: [PullReviewSubmit]
  dismiss: [{ review: number; message: string }]
  requestReviewer: [user: string]
  removeReviewer: [user: string]
  searchReviewers: [query: string]
  moreReviewers: []
  compose: [line: DiffLineRef | null]
  replyTo: [thread: number | null]
  comment: [PullLineComment]
  pend: [PullLineComment]
  discard: [PullLineComment]
  reply: [{ thread: number; body: string }]
  resolve: [thread: number]
  unresolve: [thread: number]
  draft: [body: string]
}>()

// The forms may be unmounted when they close, so the text is cleared here.
watch(
  () => props.discussion?.replying,
  () => (replyDraft.value = ''),
)
watch(reviewing, (open) => {
  if (open) return
  reviewBody.value = ''
  reviewVerdict.value = 'comment'
})
watch(dismissing, () => (dismissMessage.value = ''))

const { t } = useT()
const reviewable = computed(() => props.canReview && props.pull.state === 'open')

const tabs = computed(() => pullTabs(props.pull, props.basePath, props.tab, t))
const timeline = computed<PullEvent[]>(() => [
  {
    id: 'description',
    kind: 'comment',
    actor: props.pull.author,
    at: props.pull.opened_at,
    body: props.pull.body,
  },
  ...(props.events ?? []),
])

const threads = computed(() =>
  props.discussion
    ? {
        ...props.discussion,
        order: props.order ?? props.discussion.order,
        replyDraft: replyDraft.value || props.discussion.replyDraft,
      }
    : undefined,
)

const context = computed(() =>
  Object.fromEntries(
    (props.discussion?.threads ?? []).map((th) => [th.id, threadContext(props.files ?? [], th)]),
  ),
)

// The editor closes on Cancel, on an unchanged Save, or when the saved description arrives.
const editingBody = defineModel<boolean>('editingBody', { default: false })
const bodyDraft = defineModel<string>('bodyDraft', { default: '' })
function editBody() {
  bodyDraft.value = props.pull.body
  editingBody.value = true
}
function saveBody(body: string) {
  if (body === props.pull.body) editingBody.value = false
  else emit('saveBody', body)
}
watch(
  () => props.pull.body,
  () => (editingBody.value = false),
)

// The bar shows once the header has scrolled under the sticky line.
const anchor = ref<HTMLElement | null>(null)
const header = ref<HTMLElement | null>(null)
const stuck = ref(false)
function measure() {
  if (!anchor.value || !header.value) return
  stuck.value =
    header.value.getBoundingClientRect().bottom <= anchor.value.getBoundingClientRect().top
}
const scrollOptions = { capture: true, passive: true }
onMounted(() => {
  window.addEventListener('scroll', measure, scrollOptions)
  window.addEventListener('resize', measure, scrollOptions)
  measure()
})
onBeforeUnmount(() => {
  window.removeEventListener('scroll', measure, scrollOptions)
  window.removeEventListener('resize', measure, scrollOptions)
})
</script>

<template>
  <div :class="styles.page" :data-state="pull.state" :data-draft="pull.draft || undefined">
    <div ref="anchor" :class="styles.sticky">
      <PynPullRequestBar
        v-show="stuck"
        :class="styles.bar"
        :number="pull.number"
        :title="pull.title"
        :state="pull.state"
        :draft="pull.draft"
      >
        <slot name="bar-actions" />
      </PynPullRequestBar>
    </div>
    <div :class="styles.head">
      <div v-if="$slots.notices" :class="styles.notices"><slot name="notices" /></div>
      <div ref="header">
        <PynPullRequestHeader
          :pull="pull"
          :now="now"
          :editable="editable"
          :title-saving="titleSaving"
          :title-error="titleError"
          v-model:editing="editingTitle"
          v-model:draft="titleDraft"
          @edit-title="emit('editTitle')"
          @save-title="emit('saveTitle', $event)"
        />
      </div>
      <PynTabs :items="tabs" :label="t('pullRequestPage.label')" />
    </div>
    <div :class="styles.content">
      <PynPageColumns v-if="tab === 'overview'" :side-label="t('pullRequestPage.details')">
        <div :class="styles.main">
          <PynMergeBox
            v-model:method="method"
            :pull="pull"
            :me="me"
            :now="now"
            :can-merge="canMerge"
            :can-mark-ready="canMarkReady"
            :can-force-unlock="canForceUnlock"
            :busy="merging"
            :error="mergeError"
            :unlock-busy="unlockBusy"
            :unlock-error="unlockError"
            :merge-message="mergeMessage"
            :message-editable="messageEditable"
            :can-delete-branch="canDeleteBranch"
            :branch-deleted="branchDeleted"
            :branch-busy="branchBusy"
            :branch-error="branchError"
            :policy-href="policyHref"
            @merge="(m, message) => emit('merge', m, message)"
            @delete-branch="emit('deleteBranch')"
            @restore-branch="emit('restoreBranch')"
            @ready="emit('ready')"
            @force-unlock="emit('forceUnlock', $event)"
            @force-unlock-all="emit('forceUnlockAll', $event)"
          />
          <PynPullReviews
            v-if="pull.reviews"
            v-model:dismissing="dismissing"
            v-model:message="dismissMessage"
            :status="pull.reviews"
            :now="now"
            :can-dismiss="canDismissReviews && pull.state === 'open'"
            :busy="dismissBusy"
            :error="dismissError"
            @dismiss="emit('dismiss', $event)"
          />
          <PynReviewForm
            v-if="reviewable"
            v-model:adding="reviewing"
            v-model:body="reviewBody"
            v-model:verdict="reviewVerdict"
            :can-approve="canApprove"
            :approve-note="approveNote"
            :pending="discussion?.pending?.length"
            :busy="reviewBusy"
            :error="reviewError"
            @submit="emit('review', $event)"
          />
          <PynPullTimeline
            :events="timeline"
            :owner="owner"
            :name="name"
            :now="now"
            :order="order ?? discussion?.order"
            pin-first
            :has-more="hasMoreEvents"
            :more-at="eventsMoreAt === undefined ? undefined : eventsMoreAt + 1"
            :hidden-count="hiddenEvents"
            :busy="eventsBusy"
            :threads="discussion?.threads"
            :base-path="basePath"
            :context="context"
            :editable-ids="editable ? ['description'] : undefined"
            :editing-id="editingBody ? 'description' : undefined"
            @edit="editBody"
            @more="emit('moreEvents')"
          >
            <template #editor>
              <PynCommentForm
                v-model="bodyDraft"
                :label="t('pullRequestPage.description.label')"
                :placeholder="t('pullRequestPage.description.placeholder')"
                :submit-label="t('pullRequestPage.description.save')"
                :rows="8"
                allow-empty
                cancelable
                :busy="bodySaving"
                :error="bodyError"
                @submit="saveBody"
                @cancel="editingBody = false"
              />
            </template>
          </PynPullTimeline>
          <slot name="comment" />
        </div>
        <template #side>
          <PynPullSide
            :pull="pull"
            :can-manage="canManage"
            :can-request-reviewers="canRequestReviewers"
            :reviewer-candidates="reviewerCandidates"
            :reviewers-busy="reviewersBusy"
            :reviewers-error="reviewersError"
            :reviewer-searchable="reviewerSearchable"
            :reviewer-search-busy="reviewerSearchBusy"
            :reviewer-search-error="reviewerSearchError"
            :reviewer-has-more="reviewerHasMore"
            :reviewer-loading-more="reviewerLoadingMore"
            @reopen="emit('reopen')"
            @request-reviewer="emit('requestReviewer', $event)"
            @remove-reviewer="emit('removeReviewer', $event)"
            @search-reviewers="emit('searchReviewers', $event)"
            @more-reviewers="emit('moreReviewers')"
          />
          <slot name="side" />
        </template>
      </PynPageColumns>
      <PynPullCommits v-else-if="tab === 'commits'" :commits="commits ?? []" :now="now" />
      <PynEmptyState
        v-else-if="tab === 'checks'"
        kind="unsupported"
        icon="check-circle"
        :title="t('pullRequestPage.checks.title')"
        :description="t('pullRequestPage.checks.description')"
      />
      <template v-else>
        <PynReviewForm
          v-if="reviewable"
          v-model:adding="reviewing"
          v-model:body="reviewBody"
          v-model:verdict="reviewVerdict"
          :class="styles.review"
          :can-approve="canApprove"
          :approve-note="approveNote"
          :pending="discussion?.pending?.length"
          :busy="reviewBusy"
          :error="reviewError"
          @submit="emit('review', $event)"
        />
        <PynDiffView
          v-model:layout="layout"
          v-model:filter="filter"
          :files="files ?? []"
          :viewed="viewed"
          :me="me"
          :now="now"
          :loading="filesLoading"
          :error="filesError"
          :discussion="threads"
          @update:viewed="emit('update:viewed', $event)"
          @expand="emit('expand', $event)"
          @compose="emit('compose', $event)"
          @reply-to="emit('replyTo', $event)"
          @comment="emit('comment', $event)"
          @pend="emit('pend', $event)"
          @discard="emit('discard', $event)"
          @reply="emit('reply', $event)"
          @resolve="emit('resolve', $event)"
          @unresolve="emit('unresolve', $event)"
          @draft="emit('draft', $event)"
          @reply-draft="replyDraft = $event"
        >
          <template #toolbar><slot name="files-toolbar" /></template>
        </PynDiffView>
      </template>
    </div>
  </div>
</template>

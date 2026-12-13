import type { DiffLineRef, DiffSide } from './diff.types'
import type { LockInfo } from './lock.types'
import type { PublicIdentity } from './profile.types'
import type { SignatureVerification } from './signature.types'

// Provisional: pull requests are server issue pyn#696 and not built yet. The shapes follow the
// reference layout and the server's merge types (`MergeOutcome`, `MergeFastForward`).

export type PullRequestState = 'open' | 'merged' | 'closed'

export type PullReviewState = 'none' | 'requested' | 'approved' | 'changes_requested'

/** What a merge preview reports (`MergeOutcome`). */
export type PullMergeOutcome = 'up_to_date' | 'fast_forward' | 'merge' | 'conflicted'

/** How the merge is written (`MergeFastForward`): fast-forward when possible, never, or only. */
export type PullMergeMethod = 'allow' | 'never' | 'only'

export interface PullRequestSummary {
  number: number
  title: string
  state: PullRequestState
  author: PublicIdentity
  /** Target branch. */
  base: string
  /** Source branch. */
  head: string
  /** The head branch's tip; the merge box closes its confirm step when it moves. */
  head_commit?: string
  opened_at: string
  closed_at?: string | null
  merged_at?: string | null
  /** Who merged it. */
  merged_by?: PublicIdentity | null
  comments: number
  review: PullReviewState
  additions: number
  deletions: number
  /** Opens the pull request; the list rows link here. */
  href?: string
  /** Locks other people hold on the changed paths. */
  locked?: number
  /** Not ready for review; it cannot be merged until marked ready. */
  draft?: boolean
}

export interface PullConflict {
  path: string
  /** `MergeConflictKind`. */
  kind: string
  /** The path's mode in the policy. */
  mode?: 'shared' | 'exclusive'
  /** The file cannot be merged by content. */
  binary?: boolean
}

export interface PullRequest extends PullRequestSummary {
  body: string
  commits: number
  changed_files: number
  outcome?: PullMergeOutcome
  conflicts?: PullConflict[]
  /** Locks on the changed paths, whoever holds them; those held by others block the merge. */
  locks?: LockInfo[]
  approvals?: { approved: number; required: number }
  threads?: { resolved: number; total: number }
  participants?: PublicIdentity[]
  /** Where the reviews stand against the repository's review rule. */
  reviews?: PullReviewStatus
}

/** What a review says (the server's `PullReviewState`). */
export type PullReviewVerdict = 'comment' | 'approve' | 'request_changes'

/** Why the review rule refuses the merge; the code a merge answers with. */
export type PullReviewBlock = 'pull_approvals_required' | 'pull_changes_requested'

export interface PullReviewRule {
  /** Approvals from people other than the author, 0 to 10. */
  required_approvals: number
  /** Only approvals given on the current head commit count. */
  dismiss_stale_approvals: boolean
  /** A standing request for changes blocks the merge. */
  block_on_requested_changes: boolean
}

/** A reviewer's standing review. */
export interface PullReviewer {
  reviewer: PublicIdentity
  state: PullReviewVerdict
  /** The review's id, for dismissing it. */
  review: number
  submitted_at: string
  /** Given on an earlier head commit. */
  stale: boolean
}

export interface PullReviewRequest {
  reviewer: PublicIdentity
  requested_by?: PublicIdentity
  requested_at?: string
}

export interface PullReviewStatus {
  rule: PullReviewRule
  /** Approvals that count toward the rule. */
  approvals: number
  stale_approvals: number
  changes_requested_by: PublicIdentity[]
  reviewers: PullReviewer[]
  requested_reviewers: PullReviewRequest[]
  unresolved_threads: number
  /** Null when the rule lets it merge. */
  blocked_by?: PullReviewBlock | null
}

/** What `PynReviewForm` submits. */
export interface PullReviewSubmit {
  state: PullReviewVerdict
  body: string
}

/** A comment on one line of the diff: `line` is 1-based in the file on `side`. */
export interface PullLineComment {
  path: string
  side: DiffSide
  line: number
  body: string
}

export interface PullThreadComment {
  id: number
  author: PublicIdentity
  body: string
  created_at: string
  /** The review it was submitted with. */
  review?: number | null
}

/** A thread of comments on one line. */
export interface PullThread {
  id: number
  path: string
  side: DiffSide
  /** Where the line is in the diff now; null when outdated. */
  line: number | null
  original_line: number
  outdated: boolean
  resolved: boolean
  resolved_by?: PublicIdentity | null
  resolved_at?: string | null
  /** Oldest first; the first starts the thread. */
  comments: PullThreadComment[]
}

export interface PullCommit {
  id: string
  message: string
  author: PublicIdentity
  committed_at: string
  href?: string
  verification?: SignatureVerification | null
}

/** How comments are listed; matches the account preference `comment_order`. */
export type CommentOrder = 'oldest_first' | 'newest_first'

export type PullEventKind =
  | 'comment'
  | 'merged'
  | 'closed'
  | 'reopened'
  | 'reviewed'
  | 'review_dismissed'
  | 'review_requested'
  | 'review_request_removed'

export interface PullEvent {
  id: string
  kind: PullEventKind
  actor: PublicIdentity
  at: string
  /** Markdown of a comment, a review, or a dismissal's message. */
  body?: string
  /** The verdict of a `reviewed` event. */
  review_state?: PullReviewVerdict | null
  /** The review a `reviewed` or `review_dismissed` event is about. */
  review?: number | null
  /** The reviewer a review request or dismissal names. */
  subject?: PublicIdentity | null
}

/** What `PynPullRequestForm` submits. */
export interface NewPullRequest {
  title: string
  body: string
  draft: boolean
  base: string
  head: string
}

export type PullTab = 'overview' | 'commits' | 'checks' | 'files'

/** Line comments shown on a diff, and which forms are open. */
export interface DiffDiscussion {
  threads: PullThread[]
  /** Comments held for the review being written. */
  pending?: PullLineComment[]
  /** Shows a button on each line that opens a comment form there. */
  canComment?: boolean
  canReply?: boolean
  /** May resolve any thread; whoever started one may always resolve it. */
  canResolve?: boolean
  me?: string
  /** The line whose comment form is open. */
  composing?: DiffLineRef | null
  /** The thread whose reply form is open. */
  replying?: number | null
  /** The open comment form's text, kept by the app so a reload does not lose it; see the `draft` event. */
  draft?: string
  /** The open reply form's text, kept like `draft`; see the `replyDraft` event. */
  replyDraft?: string
  /** The thread being resolved or reopened; `error` shows on it. */
  acting?: number | null
  /** The owner is frozen: nothing may be resolved, whoever started the thread. */
  frozen?: boolean
  busy?: boolean
  error?: string
  /** How each thread lists its comments; oldest first when not given. */
  order?: CommentOrder
  /** The repository, for links in the comments' Markdown. */
  owner: string
  name: string
}

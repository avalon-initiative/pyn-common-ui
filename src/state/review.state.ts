import { pluralize } from '../utils/plural'
import type { DiffFile, DiffLine, DiffSide } from '../types/diff.types'
import type { PublicIdentity } from '../types/profile.types'
import type {
  DiffDiscussion,
  PullEvent,
  PullLineComment,
  PullReviewStatus,
  PullReviewVerdict,
  PullThread,
} from '../types/pull-request.types'

export const REVIEW_VERDICTS: { id: PullReviewVerdict; label: string; help: string }[] = [
  { id: 'comment', label: 'Comment', help: 'Submit general feedback without explicit approval.' },
  { id: 'approve', label: 'Approve', help: 'Give your approval to merge these changes.' },
  {
    id: 'request_changes',
    label: 'Request changes',
    help: 'Submit feedback that must be addressed before merging.',
  },
]

/** The timeline verb of a review. */
export const REVIEW_VERB: Record<PullReviewVerdict, string> = {
  comment: 'reviewed',
  approve: 'approved these changes',
  request_changes: 'requested changes',
}

export const REVIEW_ICON: Record<PullReviewVerdict, string> = {
  comment: 'comment',
  approve: 'check',
  request_changes: 'file-diff',
}

/** The side and line a unified row comments on: a deleted line the base's, any other the head's. */
export function rowTarget(l: DiffLine): { side: DiffSide; line: number } | null {
  if (l.kind === 'delete') return l.oldNo ? { side: 'left', line: l.oldNo } : null
  return l.newNo ? { side: 'right', line: l.newNo } : null
}

export const lineKey = (side: DiffSide, line: number) => `${side}:${line}`

/** The sides and lines a unified row shows: a context line is on both sides. */
export function rowKeys(l: DiffLine): string[] {
  const out: string[] = []
  if (l.oldNo && l.kind !== 'add') out.push(lineKey('left', l.oldNo))
  if (l.newNo && l.kind !== 'delete') out.push(lineKey('right', l.newNo))
  return out
}

/** The element id of a line thread, so other pages can link to it. */
export const threadAnchor = (id: number) => `thread-${id}`

/** A thread's comments submitted with the review, with their thread, oldest first. */
export function reviewComments(threads: PullThread[] | undefined, review?: number | null) {
  if (review == null) return []
  return (threads ?? [])
    .flatMap((thread) =>
      thread.comments.filter((c) => c.review === review).map((comment) => ({ thread, comment })),
    )
    .sort((a, b) => a.comment.id - b.comment.id)
}

/** Up to `count` diff lines ending at the thread's line; none when outdated or not in the diff. */
export function threadContext(files: DiffFile[], t: PullThread, count = 3): DiffLine[] {
  if (t.line == null) return []
  const key = lineKey(t.side, t.line)
  for (const { lines } of files.find((f) => f.path === t.path)?.hunks ?? []) {
    const i = lines.findIndex((l) => rowKeys(l).includes(key))
    if (i >= 0) return lines.slice(Math.max(0, i - count + 1), i + 1)
  }
  return []
}

const shownKeys = (file: DiffFile) => new Set(file.hunks.flatMap((h) => h.lines.flatMap(rowKeys)))

/** A file's threads by the line they sit on; outdated ones and lines not shown go to `rest`. */
export function placeThreads(file: DiffFile, threads: PullThread[]) {
  const keys = shownKeys(file)
  const at = new Map<string, PullThread[]>()
  const rest: PullThread[] = []
  for (const t of threads) {
    if (t.path !== file.path) continue
    const key = t.line == null ? '' : lineKey(t.side, t.line)
    if (!key || !keys.has(key)) rest.push(t)
    else at.set(key, [...(at.get(key) ?? []), t])
  }
  return { at, rest }
}

/** A file's pending comments by line key; those on lines the diff no longer shows go to `rest`. */
export function placePending(file: DiffFile, pending: PullLineComment[] | undefined) {
  const keys = shownKeys(file)
  const at = new Map<string, PullLineComment[]>()
  const rest: PullLineComment[] = []
  for (const c of pending ?? []) {
    if (c.path !== file.path) continue
    const key = lineKey(c.side, c.line)
    if (!keys.has(key)) rest.push(c)
    else at.set(key, [...(at.get(key) ?? []), c])
  }
  return { at, rest }
}

/** Threads and pending comments on paths none of `files` has, such as a path that left the diff. */
export function unlisted(files: DiffFile[], d: DiffDiscussion | undefined) {
  const paths = new Set(files.map((f) => f.path))
  return {
    threads: (d?.threads ?? []).filter((t) => !paths.has(t.path)),
    pending: (d?.pending ?? []).filter((c) => !paths.has(c.path)),
  }
}

/** Whoever started a thread may resolve it, `canResolve` covers everyone else allowed; never when frozen. */
export const mayResolve = (
  t: PullThread,
  me: string | undefined,
  canResolve?: boolean,
  frozen?: boolean,
) => !frozen && (!!canResolve || (!!me && t.comments[0]?.author.user === me))

export interface ReviewerRow {
  reviewer: PublicIdentity
  /** `requested` while the review is awaited. */
  state: PullReviewVerdict | 'requested'
  /** The standing review of someone asked again, which still counts. */
  standing?: PullReviewVerdict
  stale?: boolean
  review?: number
}

/** Requested reviewers first (still awaited, with any standing review), then the other reviews. */
export function reviewerRows(s: PullReviewStatus | undefined): ReviewerRow[] {
  if (!s) return []
  const byUser = new Map(s.reviewers.map((r) => [r.reviewer.user, r]))
  const requested: ReviewerRow[] = s.requested_reviewers.map((q) => {
    const r = byUser.get(q.reviewer.user)
    return r
      ? {
          reviewer: q.reviewer,
          state: 'requested',
          standing: r.state,
          stale: r.stale,
          review: r.review,
        }
      : { reviewer: q.reviewer, state: 'requested' }
  })
  const asked = new Set(requested.map((r) => r.reviewer.user))
  const given = s.reviewers
    .filter((r) => !asked.has(r.reviewer.user))
    .map((r) => ({ reviewer: r.reviewer, state: r.state, stale: r.stale, review: r.review }))
  return [...requested, ...given]
}

const names = (people: PublicIdentity[]) => people.map((p) => p.user).join(', ')

/** The review heading of the merge box. */
export function reviewSummary(s: PullReviewStatus): {
  tone: 'success' | 'attention' | 'danger' | 'neutral'
  title: string
  text: string
} {
  const required = s.rule.required_approvals
  const plural = (n: number) => `${n} approving ${n === 1 ? 'review' : 'reviews'}`
  if (s.blocked_by === 'pull_changes_requested')
    return {
      tone: 'danger',
      title: 'Changes requested',
      text: `${names(s.changes_requested_by)} requested changes; the merge waits until that is dismissed or replaced.`,
    }
  if (s.blocked_by === 'pull_approvals_required')
    return {
      tone: 'attention',
      title: 'Review required',
      text: `At least ${plural(required)} ${required === 1 ? 'is' : 'are'} required; ${s.approvals} so far.`,
    }
  if (s.changes_requested_by.length)
    return {
      tone: 'attention',
      title: 'Changes requested',
      text: `${names(s.changes_requested_by)} requested changes.`,
    }
  if (s.approvals > 0)
    return {
      tone: 'success',
      title: 'Changes approved',
      text: `${plural(s.approvals)}${required ? ` of ${required} required` : ''}.`,
    }
  if (s.requested_reviewers.length)
    return {
      tone: 'neutral',
      title: 'Review requested',
      text: `Awaiting review from ${names(s.requested_reviewers.map((r) => r.reviewer))}.`,
    }
  return { tone: 'neutral', title: 'No reviews', text: 'Nobody has reviewed this yet.' }
}

/** Approvals as the merge box's segment counts them. */
export const approvalCounts = (s: PullReviewStatus) => ({
  approved: s.approvals,
  required: s.rule.required_approvals,
})

/** "1 of 2 required", or "1 approval, none required" without a rule. */
export function approvalsText(a: { approved: number; required: number }): string {
  return a.required > 0
    ? `${a.approved} of ${a.required} required`
    : `${pluralize(a.approved, 'approval')}, none required`
}

/** Resolved and total threads, for the merge box. */
export const threadCounts = (threads: PullThread[]) => ({
  resolved: threads.filter((t) => t.resolved).length,
  total: threads.length,
})

/** The verb, icon and named person of a timeline event other than a comment. */
export function eventLine(e: PullEvent): { verb: string; icon: string; subject?: string } {
  const subject = e.subject?.user
  switch (e.kind) {
    case 'merged':
      return { verb: 'merged this pull request', icon: 'merge' }
    case 'closed':
      return { verb: 'closed this pull request', icon: 'pull-closed' }
    case 'reopened':
      return { verb: 'reopened this pull request', icon: 'pull-request' }
    case 'reviewed': {
      const v = e.review_state ?? 'comment'
      return { verb: REVIEW_VERB[v], icon: REVIEW_ICON[v] }
    }
    case 'review_dismissed':
      return { verb: `dismissed ${subject ? `${subject}'s` : 'a'} review`, icon: 'close' }
    case 'review_requested':
      return { verb: `requested a review from ${subject ?? 'someone'}`, icon: 'eye' }
    case 'review_request_removed':
      return { verb: `removed the request for review from ${subject ?? 'someone'}`, icon: 'eye' }
    default:
      return { verb: 'commented', icon: 'comment' }
  }
}

import type { DiffFile, DiffLine, DiffSide } from '../types/diff.types'
import type { PublicIdentity } from '../types/profile.types'
import type {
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

/** Pending comments of one file by line key. */
export function placePending(path: string, pending: PullLineComment[] | undefined) {
  const at = new Map<string, PullLineComment[]>()
  for (const c of pending ?? []) {
    if (c.path !== path) continue
    const key = lineKey(c.side, c.line)
    at.set(key, [...(at.get(key) ?? []), c])
  }
  return at
}

/** Whoever started a thread may resolve it; `canResolve` covers everyone else allowed. */
export const mayResolve = (t: PullThread, me: string | undefined, canResolve?: boolean) =>
  !!canResolve || (!!me && t.comments[0]?.author.user === me)

export interface ReviewerRow {
  reviewer: PublicIdentity
  /** `requested` while the review is awaited. */
  state: PullReviewVerdict | 'requested'
  stale?: boolean
  review?: number
}

/** Requested reviewers first (still awaited), then each standing review. */
export function reviewerRows(s: PullReviewStatus | undefined): ReviewerRow[] {
  if (!s) return []
  const requested = s.requested_reviewers.map((r) => ({
    reviewer: r.reviewer,
    state: 'requested' as const,
  }))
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

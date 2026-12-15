import { translate } from './i18n.state'
import { reviewSummary } from './review.state'
import { formatDate } from '../utils/datetime'
import type { Translate } from '../types/i18n.types'
import type { LockInfo } from '../types/lock.types'
import type { TabItem } from '../types/tabs.types'
import type {
  PullCommit,
  PullConflict,
  PullMergeMethod,
  PullRequest,
  PullRequestState,
  PullRequestSummary,
  PullReviewState,
  PullTab,
} from '../types/pull-request.types'

export function pullStateLabel(state: PullRequestState, t: Translate = translate): string {
  if (state === 'merged') return t('pullState.state.merged')
  if (state === 'closed') return t('pullState.state.closed')
  return t('pullState.state.open')
}

/** An open draft; merged and closed pull requests show their state instead. */
export const isDraft = (pr: Pick<PullRequestSummary, 'state' | 'draft'>) =>
  pr.state === 'open' && !!pr.draft

export const mergeMethods = (
  t: Translate = translate,
): { id: PullMergeMethod; label: string; hint: string }[] => [
  {
    id: 'allow',
    label: t('pullState.method.allow.label'),
    hint: t('pullState.method.allow.hint'),
  },
  {
    id: 'never',
    label: t('pullState.method.never.label'),
    hint: t('pullState.method.never.hint'),
  },
  { id: 'only', label: t('pullState.method.only.label'), hint: t('pullState.method.only.hint') },
]

const TAB_PATH: Record<PullTab, string> = {
  overview: '',
  commits: '/commits',
  checks: '/checks',
  files: '/files',
}

/** The page's tabs; `base` is the pull request's own path, e.g. `/acme/game/pulls/12`. */
export function pullTabs(
  pr: Pick<PullRequest, 'commits' | 'changed_files'>,
  base: string,
  current: PullTab,
  t: Translate = translate,
): TabItem[] {
  const item = (tab: PullTab, label: string, icon: string, count?: number): TabItem => ({
    label,
    icon,
    count,
    href: base + TAB_PATH[tab],
    current: tab === current,
  })
  return [
    item('overview', t('pullState.tab.overview'), 'list'),
    item('commits', t('pullState.tab.commits'), 'commit', pr.commits),
    item('checks', t('pullState.tab.checks'), 'check-circle'),
    item('files', t('pullState.tab.files'), 'file-diff', pr.changed_files),
  ]
}

/** Locks held by someone other than `me`, or by one of their agents; these block a merge. */
export const pullLocksByOthers = (locks: LockInfo[] | undefined, me?: string): LockInfo[] =>
  (locks ?? []).filter((l) => l.owner !== me || !!l.agent)

export type MergeBlocker = 'draft' | 'conflicts' | 'locks' | 'reviews'

export function mergeBlockers(pr: PullRequest, me?: string): MergeBlocker[] {
  const out: MergeBlocker[] = []
  if (isDraft(pr)) out.push('draft')
  if (pr.outcome === 'conflicted' || pr.conflicts?.length) out.push('conflicts')
  if (pullLocksByOthers(pr.locks, me).length) out.push('locks')
  if (pr.reviews?.blocked_by) out.push('reviews')
  return out
}

export interface MergeStatus {
  tone: 'success' | 'attention' | 'danger' | 'neutral' | 'merged'
  title: string
  text: string
}

/** The merge box heading. */
export function mergeStatus(pr: PullRequest, me?: string, t: Translate = translate): MergeStatus {
  if (pr.state === 'merged')
    return {
      tone: 'merged',
      title: t('pullState.status.merged.title'),
      text: t('pullState.status.merged.text', { head: pr.head, base: pr.base }),
    }
  if (pr.state === 'closed')
    return {
      tone: 'neutral',
      title: t('pullState.status.closed.title'),
      text: t('pullState.status.closed.text'),
    }
  const blockers = mergeBlockers(pr, me)
  if (blockers.includes('draft'))
    return {
      tone: 'neutral',
      title: t('pullState.status.draft.title'),
      text: t('pullState.status.draft.text'),
    }
  if (blockers.includes('conflicts'))
    return {
      tone: 'danger',
      title: t('pullState.status.conflicts.title'),
      text: t('pullState.status.conflicts.text', { base: pr.base }),
    }
  if (blockers.includes('reviews')) {
    const { tone, title, text } = reviewSummary(pr.reviews!, t)
    return { tone: tone === 'danger' ? 'danger' : 'attention', title, text }
  }
  if (blockers.includes('locks')) {
    const n = pullLocksByOthers(pr.locks, me).length
    return {
      tone: 'attention',
      title: t('pullState.status.locks.title'),
      text: t('pullState.status.locks.text', n),
    }
  }
  if (pr.outcome === 'up_to_date')
    return {
      tone: 'neutral',
      title: t('pullState.status.upToDate.title'),
      text: t('pullState.status.upToDate.text', { base: pr.base }),
    }
  // Without review data the summary's own review state stands in.
  if (!pr.reviews && pr.review === 'requested')
    return {
      tone: 'attention',
      title: t('pullState.status.requested.title'),
      text: t('pullState.status.requested.text'),
    }
  if (!pr.reviews && pr.review === 'changes_requested')
    return {
      tone: 'danger',
      title: t('pullState.status.changes.title'),
      text: t('pullState.status.changes.text'),
    }
  return {
    tone: 'success',
    title: t('pullState.status.ready.title'),
    text: t('pullState.status.ready.text', { base: pr.base }),
  }
}

export function reviewLabel(state: PullReviewState, t: Translate = translate): string {
  if (state === 'requested') return t('pullState.review.requested')
  if (state === 'approved') return t('pullState.review.approved')
  if (state === 'changes_requested') return t('pullState.review.changesRequested')
  return ''
}

/** "opened 2 hours ago", "merged ..." or "closed ...": the verb and time for the state. */
export function pullWhen(
  pr: PullRequestSummary,
  t: Translate = translate,
): { verb: string; at: string } {
  if (pr.state === 'merged' && pr.merged_at)
    return { verb: t('pullState.when.merged'), at: pr.merged_at }
  if (pr.state === 'closed' && pr.closed_at)
    return { verb: t('pullState.when.closed'), at: pr.closed_at }
  return { verb: t('pullState.when.opened'), at: pr.opened_at }
}

/** Open and closed (merged or closed) counts for the list tabs. */
export function pullCounts(prs: PullRequestSummary[]) {
  const open = prs.filter((p) => p.state === 'open').length
  return { open, closed: prs.length - open }
}

export const shortId = (id: string) => id.slice(0, 7)

export function segmentFill(done: number, total: number): number {
  return total > 0 ? Math.min(100, Math.round((done / total) * 100)) : 0
}

/** Commits grouped by calendar day (as dated in `formatDate`), keeping their order. */
export function commitDays(commits: PullCommit[]): { day: string; commits: PullCommit[] }[] {
  const out: { day: string; commits: PullCommit[] }[] = []
  for (const c of commits) {
    const day = formatDate(c.committed_at)
    const last = out.at(-1)
    if (last?.day === day) last.commits.push(c)
    else out.push({ day, commits: [c] })
  }
  return out
}

export interface PullQuery {
  text: string
  /** `is:open`, `is:closed` or `is:merged`. */
  is?: 'open' | 'closed' | 'merged'
  author?: string
  head?: string
  base?: string
}

/** Splits a search into its `is:`, `author:`, `head:` and `base:` qualifiers and the free text. */
export function parsePullQuery(input: string): PullQuery {
  const q: PullQuery = { text: '' }
  const text: string[] = []
  for (const word of input.trim().split(/\s+/).filter(Boolean)) {
    const m = /^(is|author|head|base):(.+)$/i.exec(word)
    const key = m?.[1]!.toLowerCase()
    const value = m?.[2]
    if (key === 'is' && value && ['open', 'closed', 'merged'].includes(value.toLowerCase()))
      q.is = value.toLowerCase() as PullQuery['is']
    else if (key === 'author' || key === 'head' || key === 'base') q[key] = value
    else text.push(word)
  }
  q.text = text.join(' ')
  return q
}

/** Whether a pull request matches a search; `is:closed` includes merged ones, as the Closed tab does. */
export function matchesPullQuery(pr: PullRequestSummary, input: string): boolean {
  const q = parsePullQuery(input)
  if (q.is === 'open' && pr.state !== 'open') return false
  if (q.is === 'closed' && pr.state === 'open') return false
  if (q.is === 'merged' && pr.state !== 'merged') return false
  if (q.author && pr.author.user.toLowerCase() !== q.author.toLowerCase()) return false
  if (q.head && pr.head !== q.head) return false
  if (q.base && pr.base !== q.base) return false
  const t = q.text.toLowerCase()
  return !t || pr.title.toLowerCase().includes(t) || `#${pr.number}` === t
}

/** A conflict no merge can settle by content, on a path anyone may edit at once. */
export const isBinarySharedConflict = (c: PullConflict) =>
  (c.binary ?? c.kind === 'binary') && c.mode === 'shared'

/** A path the policy makes exclusive; a conversion conflict is one by definition. */
export const isExclusiveConflict = (c: PullConflict) =>
  c.mode === 'exclusive' || c.kind === 'exclusive_conversion'

/** The server reports no mode, so the person is told to check for a lock. */
export const hasUnknownMode = (c: PullConflict) => c.mode === undefined && !isExclusiveConflict(c)

const shellWord = (s: string) => (/^[\w@%+=:,./-]+$/.test(s) ? s : `'${s.replace(/'/g, `'\\''`)}'`)

// A leading `-` reads as an option and a leading `:` as pathspec magic; `./` is accepted by add, lock and checkout.
const shellPath = (s: string) => shellWord(/^[-:]/.test(s) ? `./${s}` : s)

/** One copyable block per step: a failed step must not leave the next one runnable on the wrong branch, and no block both stages and commits. */
export interface ConflictCommands {
  /** Step 1. */
  switch: string[]
  /** Step 2; the merge stops on the conflicts. */
  merge: string[]
  /** Step 3, once the files are resolved by hand: staging marks a file resolved. */
  stage: string[]
  /** Step 4; `pyn commit` refuses while a conflicted path is unstaged. */
  conclude: string[]
}

export function conflictCommands(
  pr: Pick<PullRequest, 'base' | 'head' | 'conflicts'>,
): ConflictCommands {
  const conflicts = pr.conflicts ?? []
  return {
    switch: ['pyn fetch', `pyn switch ${shellWord(pr.head)}`],
    merge: ['pyn pull', `pyn merge ${shellWord(`origin/${pr.base}`)}`],
    stage: conflicts.map((c) => `pyn add ${shellPath(c.path)}`),
    conclude: [
      ...conflicts.filter(isExclusiveConflict).map((c) => `pyn lock ${shellPath(c.path)}`),
      'pyn commit',
      'pyn push',
    ],
  }
}

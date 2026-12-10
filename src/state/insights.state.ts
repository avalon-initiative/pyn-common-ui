import { authoredAt } from './commit.state'
import type { Commit } from '../types/commit.types'
import type { CommitWeek, Contributor } from '../types/insights.types'

export const INSIGHT_WEEKS = 12

const WEEK_MS = 7 * 24 * 3_600_000

/** Start of the counted window, for the commits request's `since`. */
export const commitActivitySince = (now: Date, weeks = INSIGHT_WEEKS): string =>
  new Date(now.getTime() - weeks * WEEK_MS).toISOString()

const inWindow = (commits: Commit[], now: Date, weeks: number) => {
  const from = now.getTime() - weeks * WEEK_MS
  return commits.filter((c) => Date.parse(authoredAt(c)) >= from)
}

/** Rolling seven-day buckets ending at `now`, oldest first; a later author time counts in the last. */
export function commitsPerWeek(commits: Commit[], now: Date, weeks = INSIGHT_WEEKS): CommitWeek[] {
  const from = now.getTime() - weeks * WEEK_MS
  const counts = Array.from({ length: weeks }, () => 0)
  for (const c of inWindow(commits, now, weeks)) {
    const i = Math.floor((Date.parse(authoredAt(c)) - from) / WEEK_MS)
    counts[Math.min(i, weeks - 1)]! += 1
  }
  return counts.map((count, i) => ({ start: new Date(from + i * WEEK_MS).toISOString(), count }))
}

/** Authors in the window by current account name, most commits first. */
export function commitContributors(
  commits: Commit[],
  now: Date,
  weeks = INSIGHT_WEEKS,
): Contributor[] {
  const byAccount = new Map<string, Contributor>()
  for (const c of inWindow(commits, now, weeks)) {
    const account = c.author_current || c.author_public?.user || c.author.name
    const found = byAccount.get(account) ?? { account, identity: null, commits: 0 }
    found.identity ??= c.author_public
    found.commits += 1
    byAccount.set(account, found)
  }
  return [...byAccount.values()].sort(
    (a, b) => b.commits - a.commits || a.account.localeCompare(b.account),
  )
}

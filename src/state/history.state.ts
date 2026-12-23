import { formatDate } from '../utils/datetime'
import type { Revision } from '../types/repo.types'

export const FILTER_DEBOUNCE_MS = 300

/** The history `filter` matching everything under a folder; glob characters in its name stay literal. */
export const folderFilter = (path: string): string => `${path.replace(/[*?[\]{}]/g, '[$&]')}/`

/** Route query for the history tab; path and filter are mutually exclusive. */
export function historyQuery(path: string, filter: string): Record<string, string> {
  if (path) return { path }
  return filter ? { filter } : {}
}

export interface DayGroup<T> {
  /** "Oct 08 2026" in the browser's timezone. */
  day: string
  items: T[]
}

/** Consecutive items on the same calendar day, in the given order. */
export function groupByDay<T extends { created_at: string }>(items: T[]): DayGroup<T>[] {
  const days: DayGroup<T>[] = []
  for (const item of items) {
    const day = formatDate(item.created_at)
    const last = days[days.length - 1]
    if (last?.day === day) last.items.push(item)
    else days.push({ day, items: [item] })
  }
  return days
}

/** The revisions one commit made; `commit` is null for revisions from servers that predate it. */
export interface CommitGroup {
  key: string
  commit: string | null
  created_at: string
  revisions: Revision[]
}

/** The commit hash as `pyn log` prints it: the first 10 hex characters. */
export const shortHash = (commit: string) => commit.slice(0, 10)

/** Whether a lone revision shows `rN`: it has one, and its path is exclusive or it has no commit hash. */
export const showsRevision = (rev: Revision) =>
  rev.id != null && (!rev.commit || rev.mode === 'exclusive')

/** The id of a lone revision: the short hash, `rN`, or both. */
export function revisionLabel(rev: Revision): string {
  if (!rev.commit) return rev.id != null ? `r${rev.id}` : ''
  return showsRevision(rev) ? `${shortHash(rev.commit)} (r${rev.id})` : shortHash(rev.commit)
}

/** Consecutive revisions of the same commit, in the given order. */
export function groupByCommit(revisions: Revision[]): CommitGroup[] {
  const commits: CommitGroup[] = []
  for (const rev of revisions) {
    const last = commits[commits.length - 1]
    if (rev.commit && last?.commit === rev.commit) last.revisions.push(rev)
    else
      commits.push({
        key: rev.commit ?? `r${rev.id ?? rev.created_at}:${rev.path}`,
        commit: rev.commit ?? null,
        created_at: rev.created_at,
        revisions: [rev],
      })
  }
  return commits
}

/** Paths whose newest listed revision is exclusive; they show `rN` on every row, as `pyn log` does. */
export function exclusivePaths(revisions: Revision[]): Set<string> {
  const newest = new Map<string, Revision>()
  for (const rev of revisions) {
    const seen = newest.get(rev.path)
    const newer =
      !seen ||
      (rev.id != null && seen.id != null ? rev.id > seen.id : rev.created_at > seen.created_at)
    if (newer) newest.set(rev.path, rev)
  }
  return new Set([...newest.values()].filter((r) => r.mode === 'exclusive').map((r) => r.path))
}

export type HistoryRange = 'all' | 'day' | 'week' | 'month' | 'year'

export const HISTORY_RANGES: { value: HistoryRange; label: string }[] = [
  { value: 'all', label: 'All time' },
  { value: 'day', label: 'Last day' },
  { value: 'week', label: 'Last week' },
  { value: 'month', label: 'Last month' },
  { value: 'year', label: 'Last year' },
]

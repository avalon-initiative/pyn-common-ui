import { formatAgo } from '../utils/ago'
import { formatLease, lockState } from '../utils/lease'
import type { FileRow, LockInfo } from '../types/lock.types'
import type { TreeMode } from '../types/tree.types'

export function splitPath(path: string): { dir: string; name: string } {
  const i = path.lastIndexOf('/')
  return i < 0 ? { dir: '', name: path } : { dir: path.slice(0, i + 1), name: path.slice(i + 1) }
}

/** Groups rows by their first path segment; files at the root go under "(root)". */
export function groupByTopLevel(rows: FileRow[]): { name: string; rows: FileRow[] }[] {
  const groups = new Map<string, FileRow[]>()
  for (const row of rows) {
    const i = row.path.indexOf('/')
    const key = i < 0 ? '(root)' : row.path.slice(0, i)
    groups.set(key, [...(groups.get(key) ?? []), row])
  }
  return [...groups].map(([name, rows]) => ({ name, rows }))
}

/** Tooltip and accessible name of each mode badge. */
export const MODE_HINTS: Record<TreeMode, string> = {
  shared: 'Shared: edited together, merged',
  exclusive: 'Exclusive: one editor at a time',
  mixed: 'Mixed: shared and exclusive paths inside',
}

export interface RowTime {
  text: string
  /** ISO time for the `<time>` element. */
  datetime: string
  /** True when the text is the lease left on a live lock. */
  lease: boolean
}

/** Lease left on a live, timed lock, otherwise when the path last changed; null when neither is known. */
export function rowTime(
  lock: LockInfo | null | undefined,
  changedAt: string | null | undefined,
  now: Date,
): RowTime | null {
  if (lock?.expires_at && lockState(lock, undefined, now) !== 'available') {
    return {
      text: `${formatLease(lock.expires_at, now)} left`,
      datetime: lock.expires_at,
      lease: true,
    }
  }
  if (changedAt) return { text: formatAgo(changedAt, now), datetime: changedAt, lease: false }
  return null
}

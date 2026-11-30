import type { LockInfo } from './lock.types'
import type { PublicIdentity } from './profile.types'
import type { Revision } from './repo.types'

export type TreeMode = 'shared' | 'exclusive' | 'mixed'

export interface Crumb {
  label: string
  /** Absent on the current location. */
  href?: string
}

export type TreeEntryKind = 'file' | 'folder'

/**
 * One path in a folder listing, with its newest revision and live lock if any. Plain data, so
 * illustrations can pass hand-written rows (see `product-picture-data.ts`).
 */
export interface TreeEntry {
  kind: TreeEntryKind
  /** The last path segment. */
  name: string
  /** Repo-relative path. */
  path: string
  mode: TreeMode
  last_change?: Revision | null
  lock?: LockInfo | null
  /** Live locks on files inside a folder; shown in the lock column when above zero. */
  locked_count?: number | null
}

export interface TreeListing {
  /** The listed folder; empty for the root. */
  path: string
  entries: TreeEntry[]
}

export interface ActivityEntry {
  id: number
  at: string
  /** Left out when the viewer may not see who acted. */
  actor?: string | null
  /** The account's current name when it was renamed. */
  actor_current?: string | null
  actor_public?: PublicIdentity | null
  /** checkout, release, checkin, restore or force_unlock. */
  action: string
  path?: string | null
}

export interface RepoSummary {
  default_branch: string
  files: number
  exclusive_files: number
  shared_files: number
  updated_at?: string | null
  locks: LockInfo[]
  /** Newest first. */
  activity: ActivityEntry[]
}

import type { PublicIdentity } from './profile.types'

/** Mirrors the server's `Lock`. */
export interface LockInfo {
  path: string
  /** The holder; left out when the viewer may not see who holds it. */
  owner?: string | null
  identity?: PublicIdentity | null
  /** Left out, like `owner`, when the viewer may not see the lease. */
  acquired_at?: string | null
  expires_at?: string | null
  /** The holder's own coding agent that took the lock; sent only to the account it belongs to. */
  agent?: string | null
}

export type LockState = 'available' | 'locked' | 'mine' | 'expiring'

export type Mode = 'shared' | 'exclusive'

/** A path in a repository's file list. */
export interface FileRow {
  path: string
  mode: Mode
  /** Head revision; absent for a shared path, and when the path is locked but has no file yet. */
  revision?: number | null
  lock?: LockInfo | null
  /** When the path last changed (ISO); without it the time column falls back to the revision. */
  last_change_at?: string | null
}

/** A lock the signed-in user holds; `owner` and `name` identify the repository. */
export interface MyLock {
  owner: string
  name: string
  path: string
  acquired_at: string
  expires_at: string
  /** The coding agent that took it, when one did. */
  agent?: string | null
}

/** A lock that could not be released, with the reason shown beside it. */
export interface ReleaseFailure {
  lock: MyLock
  message: string
}

/** A row of the locks page; `repo` (`owner/name`) adds a repository column. */
export interface LockListItem extends LockInfo {
  repo?: string
  repoHref?: string
  /** Defaults to `exclusive`. */
  mode?: Mode
  /** A failed release, shown under the path. */
  error?: string
}

export type LockView = 'all' | 'mine' | 'expiring' | 'stale'
export type LockRowState = 'mine' | 'locked' | 'expiring' | 'stale'

/** Where a repository's per-person lock limit comes from: the policy file, the repository setting or the server default. */
export type LockLimitSource = 'policy' | 'setting' | 'default'

/** The viewer's locks in one repository against its limit; `href` of a held lock links to it. */
export interface LockUsage {
  limit: number
  held: { path: string; href?: string; agent?: string | null }[]
  /** Where "and N more" links when several locks are held. */
  locksHref?: string
}

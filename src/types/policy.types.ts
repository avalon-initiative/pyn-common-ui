import type { LockInfo, Mode } from './lock.types'
import type { PublicIdentity } from './profile.types'

export type PolicyNoticeKind =
  'lock_required' | 'lock_held' | 'stale_base' | 'invalid_rules' | 'error'

/** One problem found in the policy text; `line` is 1-based and absent when not tied to a line. */
export interface PolicyProblem {
  line?: number
  message: string
}

/** Mirrors the server's `StrandedVersion`: a branch's shared version of a path that becomes exclusive. */
export interface StrandedVersion {
  path: string
  branch: string
  branch_owner: string
  /** Null for a version of a shared path, which `commit` names. */
  revision: number | null
  commit: string
  author: string
  author_current?: string | null
  author_public?: PublicIdentity | null
  created_at: string
}

export type LockableDisagreementKind = 'lockable_shared' | 'exclusive_not_lockable'

/** Mirrors the server's `LockableDisagreement`: a path whose lockable marking and policy mode disagree. */
export interface LockableDisagreement {
  path: string
  kind: LockableDisagreementKind
}

/** Mirrors the server's `PolicyPreview`. */
export interface PolicyPreview {
  to_shared: string[]
  to_exclusive: string[]
  released_locks: LockInfo[]
  stranded?: StrandedVersion[]
  disagreements?: LockableDisagreement[]
}

/** One rule of a repository's path policy, in the order the server evaluates them. */
export interface PolicyRule {
  pattern: string
  mode: Mode
  comment?: string
}

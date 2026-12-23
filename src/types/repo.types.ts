import type { MemberSource } from './team.types'
import type { PublicIdentity } from './profile.types'
import type { Mode } from './lock.types'
import type { SignatureVerification } from './signature.types'

/** A small header label such as a lease length, the viewer's role or the owning organization. */
export interface RepoFact {
  /** Muted lead-in, such as "role"; omitted shows the value alone. */
  label?: string
  value: string
  /** Tooltip with the full explanation. */
  title?: string
}

export type Visibility = 'public' | 'private'

/** The identity of a repository, as far as navigation needs it. */
export interface RepoRef {
  owner: string
  name: string
}

/** A repository's picture; given (even null), it shows the icon, else the owner's avatar, else initials. */
export interface RepoIcon {
  iconUrl?: string | null
  ownerAvatarUrl?: string | null
}

/** A repository in the side rail; without `iconUrl` and `ownerAvatarUrl` it shows the repository glyph. */
export interface RailRepo extends RepoRef, RepoIcon {}

/** Optional extras a boxed repository row shows when the app has them. */
export interface RepoRowExtras {
  description?: string | null
  language?: string | null
  topics?: string[]
  updated_at?: string | null
  star_count?: number
  fork_count?: number
  /** The repository's icon; given (even null), the row shows it, or the owner's avatar without one. */
  icon_url?: string | null
  /** Stands in for a missing `icon_url`; given (even null), the row shows the icon. */
  owner_avatar_url?: string | null
}

/** The repository fields the pages show; the rest are filled by the server's repository listing. */
export interface RepoInfo extends RepoRef {
  id: string
  owner_id: string
  visibility: Visibility
  lease_hours: number
  created_at: string
  /** The caller's role in the repository; absent when they have none. */
  role?: string | null
  max_locks_per_user?: number
  max_locks_per_user_setting?: number | null
  max_locks_set_by_policy?: boolean
  /** The policy file's `meta.max_lease_hours`: the longest one lock may be held, renewals included. */
  max_lease_hours?: number | null
}

/** The repository settings the form sets. */
export interface RepoSettings {
  name: string
  visibility: Visibility
  lease_hours: number
  /** Omitted leaves it alone (or the server default on create); null clears to the default. */
  max_locks_per_user?: number | null
  /** Present only when the form shows the description field. */
  description?: string
  /** Present only when the form shows the links field; blank entries are dropped. */
  links?: RepoLink[]
  /** Present only when the form shows the topics field. */
  topics?: string[]
  /** Present only on create, when the default branch field is filled. */
  default_branch?: string
}

/** A named link in About, shown as `<name>: <url>`. */
export interface RepoLink {
  name: string
  url: string
}

/** What the About edit dialog saves. */
export interface RepoAboutValue {
  description: string
  topics: string[]
  links: RepoLink[]
}

/** Bytes of one language at the default branch head. */
export interface LanguageBytes {
  name: string
  bytes: number
}

/** A language's share of the breakdown, as drawn in About. */
export interface LanguageShare extends LanguageBytes {
  percent: number
  color: string
}

/** What the create-fork form submits. */
export interface ForkFormValue {
  owner: string
  name: string
  /** Omitted when left empty. */
  description?: string
  default_branch_only: boolean
}

/** What the repository form edits: the settings plus the lock-limit state the server reports. */
export type RepoFormValue = RepoSettings &
  Partial<Pick<RepoInfo, 'max_locks_per_user_setting' | 'max_locks_set_by_policy'>>

/** A person in a repository, with the effective role and where it comes from. */
export interface Member {
  user: string
  role: string
  source: MemberSource
  identity?: PublicIdentity | null
}

export interface RoleGrant {
  role: string
  permissions: string[]
}

export interface InviteInfo {
  id: string
  role: string
  created_by: string
  created_at: string
  expires_at: string
  revoked_at?: string | null
  used_at?: string | null
  used_by?: string | null
}

export interface AuditEntry {
  id: number
  at: string
  actor: string
  /** The account's current name when it was renamed. */
  actor_current?: string | null
  actor_public?: PublicIdentity | null
  action: string
  detail: string
  hash?: string
  previous?: string | null
  path?: string | null
  /** Times the event names, keyed like `expires_at` (RFC 3339). */
  times?: Record<string, string> | null
}

export interface AuditFilter {
  path: string
  actor: string
  action: string
}

export interface NewUser {
  username: string
  password: string
  role: string
}

/** One revision of a path, as the history and file views show it. */
export interface Revision {
  /** The revision number; null for a version of a shared path, which `commit` names. */
  id: number | null
  path: string
  author: string
  /** The account's current name when it was renamed. */
  author_current?: string | null
  author_public?: PublicIdentity | null
  message: string
  created_at: string
  /** Set when this revision restored the content of an earlier one. */
  restored_from?: number | null
  /** The commit that made this revision. */
  commit?: string | null
  /** The path's mode when the revision was made; absent for revisions that predate recording it. */
  mode?: Mode | null
  /** The commit's signature state; absent from servers that predate it. */
  verification?: SignatureVerification | null
}

/** A repository row of `PynRepoList`: the listing fields plus the optional extras. */
export type RepoListItem = RepoInfo & RepoRowExtras

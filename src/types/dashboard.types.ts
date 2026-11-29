import type { ActivityEntry } from './tree.types'

export type RecentKind = 'repository' | 'organization' | 'person' | 'file'

/** An item the browser remembers having opened. */
export interface RecentItem {
  label: string
  href: string
  kind: RecentKind
}

/** A notice that needs the person's attention; `href` is where to act on it. */
export interface AttentionNotice {
  id: string
  text: string
  href?: string
}

/** A note a server administrator published to every signed-in user. */
export interface Announcement {
  /** Increasing: a higher id is newer. */
  id: number
  /** Plain text. */
  title: string
  /** An `http` or `https` address. */
  link: string | null
  created_by: string
  created_at: string
}

export interface CreateAnnouncementRequest {
  title: string
  /** Null or left out for none. */
  link?: string | null
}

export type ActivityKind = 'push' | 'branch' | 'tag' | 'lock' | 'access'

/** One event in a repository the viewer can read; `owner` and `name` identify the repository. */
export interface RecentActivity extends ActivityEntry {
  owner: string
  name: string
  kind: ActivityKind
  /** The administrator who acted as `actor` in an access session. */
  acting_admin?: string | null
  detail: string
  /** Times the event names, keyed like `expires_at` (RFC 3339). */
  times?: Record<string, string> | null
}

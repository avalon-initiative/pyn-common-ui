import type { IssueSummary } from './issue.types'
import type { PullRequestSummary } from './pull-request.types'
import type { ActivityEntry } from './tree.types'

export interface WorkRepo {
  label: string
  href: string
}

/** One of your issues with its repository, as `GET /v1/me/issues` lists them. */
export interface MyIssueItem {
  owner: string
  name: string
  issue: IssueSummary
}

/** One of your pull requests with its repository, as `GET /v1/me/pulls` lists them. */
export interface MyPullItem {
  owner: string
  name: string
  pull: PullRequestSummary
}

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
  /** The start of the body as one line of plain text; null when there is no body. */
  excerpt?: string | null
  /** The whole Markdown body; null in a list page and when there is none. */
  body?: string | null
  /** Null when it stays until deleted. */
  expires_at?: string | null
  /** Only administrators see an expired announcement. */
  expired?: boolean
}

export interface CreateAnnouncementRequest {
  title: string
  /** Markdown; left out for none. */
  body?: string
  /** Null or left out for none. */
  link?: string | null
  /** 1 to 8760. Left out: the server's 7-day default; `null`: never expires. */
  expires_in_hours?: number | null
}

/** Fields left out stay as they are. */
export interface UpdateAnnouncementRequest {
  title?: string
  /** `null` removes the body. */
  body?: string | null
  /** `null` removes the link. */
  link?: string | null
  /** 1 to 8760 hours from now, which also revives an expired one; `null` removes the expiry. */
  expires_in_hours?: number | null
}

export type ActivityKind = 'push' | 'branch' | 'tag' | 'lock' | 'access' | 'pull'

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

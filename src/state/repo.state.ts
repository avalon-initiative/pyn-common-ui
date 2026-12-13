import type { RepoListItem } from '../types/repo.types'

export const PERMISSIONS = [
  'read',
  'lock',
  'checkin',
  'restore',
  'force_unlock',
  'edit_policy',
  'manage_users',
  'manage_roles',
  'view_audit',
] as const

export const AUDIT_ACTIONS = [
  'checkout',
  'release',
  'checkin',
  'restore',
  'force_unlock',
  'member_added',
  'role_changed',
  'role_permissions_changed',
  'base_role_changed',
  'token_created',
  'token_revoked',
  'repo_created',
  'repo_updated',
  'repo_deleted',
  'branch_created',
  'branch_deleted',
  'branch_renamed',
  'branch_merged',
  'tag_created',
  'tag_deleted',
  'pull_review_submitted',
  'pull_review_dismissed',
  'review_rule_changed',
] as const

/** Labels where the plain wording of the code would mislead; others read as the code in words. */
export const AUDIT_ACTION_LABELS: Record<string, string> = {
  checkout: 'Locked',
  release: 'Released',
  checkin: 'Checked in',
  restore: 'Restored',
  force_unlock: 'Force released',
  delete: 'Deleted',
  pull_opened: 'Opened pull request',
  pull_reviewed: 'Reviewed pull request',
  pull_merged: 'Merged pull request',
  pull_closed: 'Closed pull request',
  pull_reopened: 'Reopened pull request',
}

/** Readable label for an audit action code ("branch_created" -> "Branch created"). */
export function auditActionLabel(code: string): string {
  if (AUDIT_ACTION_LABELS[code]) return AUDIT_ACTION_LABELS[code]
  const text = code.replaceAll('_', ' ')
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export interface AuditTextPart {
  text: string
  /** The full object id when `text` is its shortened form. */
  id?: string
}

/** Splits text around object ids (40+ hex characters), shortening each to its first 10. */
export function splitAuditIds(text: string): AuditTextPart[] {
  return text
    .split(/\b([0-9a-f]{40,})\b/)
    .map((part, i) => (i % 2 ? { text: part.slice(0, 10), id: part } : { text: part }))
    .filter((p) => p.text)
}

export const AUDIT_TIME_LABELS: Record<string, string> = {
  expires_at: 'Expires',
  purge_at: 'Purge after',
  written_at: 'Written',
}

/** Label for an audit entry's `times` key; unknown keys drop `_at` and title-case ("locked_at" -> "Locked"). */
export function auditTimeLabel(key: string): string {
  if (AUDIT_TIME_LABELS[key]) return AUDIT_TIME_LABELS[key]
  const words = key.replace(/_at$/, '').split('_').filter(Boolean)
  return words.map((w) => w[0].toUpperCase() + w.slice(1)).join(' ')
}

export const repoSlug = (r: { owner: string; name: string }) => `${r.owner}/${r.name}`

/** Image a repository picture shows: the icon, else the owner's avatar, null for initials; undefined when neither is given. */
export function repoIconSrc(
  iconUrl?: string | null,
  ownerAvatarUrl?: string | null,
): string | null | undefined {
  if (iconUrl === undefined && ownerAvatarUrl === undefined) return undefined
  return iconUrl || ownerAvatarUrl || null
}

/** A URL with `branch` kept as a query parameter; none leaves it unchanged. */
export function withBranch(url: string, branch?: string): string {
  if (!branch) return url
  return `${url}${url.includes('?') ? '&' : '?'}branch=${encodeURIComponent(branch)}`
}

/** The app route of a repository page; `section` is empty for the files page. */
export function repoPath(
  r: { owner: string; name: string },
  section = '',
  branch?: string,
): string {
  const base = `/${encodeURIComponent(r.owner)}/${encodeURIComponent(r.name)}`
  return withBranch(section ? `${base}/${section}` : base, branch)
}

/** Tab sections whose pages show a branch. */
export const BRANCH_SECTIONS: ReadonlySet<string> = new Set(['', 'history'])

export interface RepoTab {
  section: string
  label: string
  /** Heading shared by consecutive items in a grouped settings navigation. */
  group?: string
  /** PynIcon name shown beside the label in a grouped settings navigation. */
  icon?: string
}

/** Tabs the viewer may use; the server enforces the same permissions. */
export function repoTabs(permissions: string[], isOwner: boolean): RepoTab[] {
  const has = (p: string) => permissions.includes(p)
  const tabs: RepoTab[] = [
    { section: '', label: 'Code' },
    { section: 'locks', label: 'Locks' },
    { section: 'history', label: 'History' },
  ]
  if (has('view_audit')) tabs.push({ section: 'audit', label: 'Audit' })
  if (has('manage_users')) tabs.push({ section: 'members', label: 'Members' })
  if (has('manage_roles')) tabs.push({ section: 'roles', label: 'Roles' })
  if (has('manage_users')) tabs.push({ section: 'invites', label: 'Invites' })
  if (isOwner && has('manage_roles')) tabs.push({ section: 'settings', label: 'Settings' })
  return tabs
}

export interface RepoShellTab extends RepoTab {
  /** A count shown as a badge beside the label. */
  count?: number
  /** Read by assistive technology in place of the badge. */
  countLabel?: string
  /** PynIcon name; defaults to the icon of the section. */
  icon?: string
}

/** Tab icons by section; sections without an entry get none, which hides every tab icon. */
export const TAB_ICONS: Readonly<Record<string, string>> = {
  '': 'code',
  locks: 'lock',
  pulls: 'pull-request',
  branches: 'branch',
  history: 'history',
  insights: 'insights',
  settings: 'settings',
}

/** Settings sub-pages the viewer may open; `settings` is General and the rest live under it. */
export function repoSettingsNav(
  permissions: string[],
  isOwner: boolean,
  options: { serverAdmin?: boolean } = {},
): RepoTab[] {
  const has = (p: string) => permissions.includes(p)
  const admin = options.serverAdmin === true
  const items: RepoTab[] = []
  const access = 'Access'
  if (isOwner) items.push({ section: 'settings', label: 'General', icon: 'settings' })
  if (has('manage_users')) {
    items.push({
      section: 'members',
      label: 'Collaborators and teams',
      group: access,
      icon: 'users',
    })
  }
  if (has('manage_roles')) {
    items.push({ section: 'roles', label: 'Roles', group: access, icon: 'shield' })
  }
  if (has('manage_users')) {
    items.push({ section: 'invites', label: 'Invitations', group: access, icon: 'mail' })
  }
  if (has('edit_policy')) {
    items.push({ section: 'policy', label: 'Policy', group: 'Policy and branches', icon: 'branch' })
  }
  if (has('manage_roles')) {
    items.push({
      section: 'rules',
      label: 'Rules',
      group: 'Policy and branches',
      icon: 'check-circle',
    })
  }
  // Storage sits inside the settings page, which opens for owners, admins and policy editors.
  const opens = isOwner || admin || has('edit_policy')
  if (opens && (isOwner || admin || has('manage_roles'))) {
    items.push({
      section: 'storage',
      label: 'Storage',
      group: 'Storage and audit',
      icon: 'database',
    })
  }
  if (has('view_audit')) {
    items.push({ section: 'audit', label: 'Audit log', group: 'Storage and audit', icon: 'list' })
  }
  return items
}

/** The repository tab bar; Insights only when its page exists, Settings when any settings page is visible. */
export function repoShellTabs(
  permissions: string[],
  isOwner: boolean,
  options: { insights?: boolean; serverAdmin?: boolean } = {},
): RepoShellTab[] {
  const tabs: RepoShellTab[] = [
    { section: '', label: 'Code' },
    { section: 'locks', label: 'Locks' },
    { section: 'history', label: 'History' },
  ]
  if (options.insights) tabs.push({ section: 'insights', label: 'Insights' })
  if (repoSettingsNav(permissions, isOwner, options).length > 0) {
    tabs.push({ section: 'settings', label: 'Settings' })
  }
  return tabs
}

/** The route of a settings sub-page; General is `settings` itself. */
export function repoSettingsPath(r: { owner: string; name: string }, section: string): string {
  return repoPath(r, section === 'settings' ? 'settings' : `settings/${section}`)
}

export const MAX_LOCKS_MIN = 1
export const MAX_LOCKS_MAX = 10000

/** A lock-limit input as a number; null when empty, NaN when not a whole number. */
export function parseLockLimit(text: string | number | null): number | null {
  const t = String(text ?? '').trim()
  if (t === '') return null
  return /^\d+$/.test(t) ? Number(t) : NaN
}

export type RepoListType = 'all' | 'public' | 'private'
export type RepoListSort = 'updated' | 'name'

/** What "Find a repository" matches: owner/name, or the name alone, then the description. */
export const repoSearchText = (r: RepoListItem, hideOwner?: boolean) =>
  `${hideOwner ? r.name : repoSlug(r)} ${r.description ?? ''}`.toLowerCase()

/** Filters by name or description and type, then orders by last change (newest first) or name. */
export function arrangeRepos<T extends RepoListItem>(
  repos: T[],
  query: string,
  type: RepoListType,
  sort: RepoListSort,
  hideOwner?: boolean,
): T[] {
  const q = query.trim().toLowerCase()
  const when = (r: T) => Date.parse(r.updated_at ?? r.created_at) || 0
  return repos
    .filter((r) => type === 'all' || r.visibility === type)
    .filter((r) => !q || repoSearchText(r, hideOwner).includes(q))
    .sort((a, b) => (sort === 'name' ? a.name.localeCompare(b.name) : when(b) - when(a)))
}

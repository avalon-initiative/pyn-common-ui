import { pullNumbered } from './refs.state'
import { detailPhrase, isAccessPhrased } from './activity.state'
import { repoPath } from './repo.state'
import type { Revision } from '../types/repo.types'
import type { ActivityEntry, Crumb, TreeEntry } from '../types/tree.types'

type Repo = { owner: string; name: string }

export const encodeSegments = (path: string) => path.split('/').map(encodeURIComponent).join('/')

/** The app route of a folder; the root is the repository's Code tab. */
export function treePath(r: Repo, path: string, branch?: string): string {
  const clean = path.replace(/^\/+|\/+$/g, '')
  return clean ? repoPath(r, `tree/${encodeSegments(clean)}`, branch) : repoPath(r, '', branch)
}

/** The repository name, then one crumb per folder; the last is the current location. */
export function breadcrumbs(r: Repo, path: string, branch?: string): Crumb[] {
  const parts = path.split('/').filter(Boolean)
  const crumbs: Crumb[] = [
    { label: r.name, href: parts.length ? treePath(r, '', branch) : undefined },
  ]
  parts.forEach((label, i) => {
    const last = i === parts.length - 1
    crumbs.push({
      label,
      href: last ? undefined : treePath(r, parts.slice(0, i + 1).join('/'), branch),
    })
  })
  return crumbs
}

/** The folder a route's `path` param names, always without slashes at the ends. */
export function folderParam(param: string | string[] | undefined): string {
  const raw = Array.isArray(param) ? param.join('/') : (param ?? '')
  return raw.replace(/^\/+|\/+$/g, '')
}

/** Most entries the Recent activity list shows, whatever it is given. */
export const ACTIVITY_LIMIT = 5

const VERBS: Record<string, string> = {
  checkout: 'locked',
  release: 'released',
  checkin: 'checked in',
  restore: 'restored',
  force_unlock: 'force-unlocked',
  delete: 'deleted',
  branch_created: 'created branch',
  branch_deleted: 'deleted branch',
  branch_renamed: 'renamed branch',
  branch_merged: 'merged branch',
  tag_created: 'created tag',
  tag_deleted: 'deleted tag',
  member_added: 'added a member',
  role_changed: 'changed a role',
  role_permissions_changed: 'changed role permissions',
  team_access_set: 'set team access',
  team_access_removed: 'removed team access',
  base_role_changed: 'changed the base role',
  repo_created: 'created a repository',
  pull_opened: 'opened pull request',
  pull_reviewed: 'reviewed pull request',
  pull_merged: 'merged pull request',
  pull_closed: 'closed pull request',
  pull_reopened: 'reopened pull request',
}

type Detailed = ActivityEntry & { detail?: string }

type Checkin = ActivityEntry & { owner?: string; name?: string; acting_admin?: string | null }

const SAME_PUSH_MS = 10_000

/** One push records a check-in per revision; those of a path by one account become one row. */
export function groupCheckins<T extends Checkin>(entries: T[]): { entry: T; revisions: number }[] {
  const rows: { entry: T; revisions: number }[] = []
  const open = new Map<string, { row: (typeof rows)[number]; at: number }>()
  for (const entry of entries) {
    const { action, path, owner, name, actor, acting_admin } = entry
    const key =
      action === 'checkin' && path
        ? JSON.stringify([owner, name, actor, acting_admin, path])
        : undefined
    const at = Date.parse(entry.at)
    const found = key ? open.get(key) : undefined
    if (found && Math.abs(found.at - at) <= SAME_PUSH_MS) {
      found.row.revisions++
      found.at = at
    } else {
      const row = { entry, revisions: 1 }
      rows.push(row)
      if (key) open.set(key, { row, at })
    }
  }
  return rows
}

/** The verb phrase, and the detail still to show after it. */
function sentence(e: Detailed): { verb: string; detail: string } {
  const detail = pullNumbered(e.action, e.detail ?? '')
  const phrase = detailPhrase(e.action, detail, e.actor ?? '')
  if (phrase) return { verb: phrase, detail: '' }
  const verb = VERBS[e.action] ?? e.action.replaceAll('_', ' ')
  return { verb: detail && isAccessPhrased(e.action) ? `${verb}:` : verb, detail }
}

export const activityVerb = (e: Detailed) => sentence(e).verb

/** The text that follows the verb; '' when the verb phrase already says it. */
export const activityDetail = (e: Detailed) => sentence(e).detail

/** The verb as shown: capitalised when there is no actor to lead the sentence. */
export function activityAction(e: Detailed): string {
  const verb = activityVerb(e)
  return e.actor ? verb : verb.charAt(0).toUpperCase() + verb.slice(1)
}

/** Folders before files, each group keeping the server's order. */
export const foldersFirst = (entries: TreeEntry[]): TreeEntry[] => [
  ...entries.filter((e) => e.kind === 'folder'),
  ...entries.filter((e) => e.kind !== 'folder'),
]

/** The newest last change among the entries. */
export function latestChange(entries: TreeEntry[]): Revision | null {
  let best: Revision | null = null
  for (const e of entries) {
    const c = e.last_change
    if (c && (!best || c.created_at > best.created_at)) best = c
  }
  return best
}

export interface TreeRow {
  entry: TreeEntry
  depth: number
}

const parentPath = (path: string) => path.split('/').slice(0, -1).join('/')

/** Folders along a path from the root, e.g. "a/b/c.ts" gives ["a", "a/b"]. */
export function ancestorFolders(path: string): string[] {
  const parts = path.split('/').filter(Boolean).slice(0, -1)
  return parts.map((_, i) => parts.slice(0, i + 1).join('/'))
}

/** Flat entries (every loaded path) as depth-first rows, descending only into expanded folders. */
export function treeRows(entries: TreeEntry[], expanded: string[]): TreeRow[] {
  const open = new Set(expanded)
  const children = new Map<string, TreeEntry[]>()
  for (const e of entries) {
    const parent = parentPath(e.path)
    children.set(parent, [...(children.get(parent) ?? []), e])
  }
  const rows: TreeRow[] = []
  const walk = (parent: string, depth: number) => {
    for (const entry of foldersFirst(children.get(parent) ?? [])) {
      rows.push({ entry, depth })
      if (entry.kind === 'folder' && open.has(entry.path)) walk(entry.path, depth + 1)
    }
  }
  walk('', 0)
  return rows
}

/** Paths containing the query, case-insensitively, in the given order. */
export function matchPaths(paths: string[], query: string): string[] {
  const q = query.trim().toLowerCase()
  return q ? paths.filter((p) => p.toLowerCase().includes(q)) : []
}

import { refNameProblem } from '../utils/refname'
import type { TagItem, TagOption } from '../types/tag.types'

const COMMIT = /^[0-9a-f]{4,64}$/i

/** Why `name` cannot be a new tag, or '' when it can; follows the server's ref rules. */
export function tagNameProblem(name: string, tags: TagOption[]): string {
  return refNameProblem(
    'tag',
    name.trim(),
    tags.map((t) => t.name),
  )
}

/** A commit id or an abbreviation of at least 4 hex digits. */
export function isCommitId(id: string): boolean {
  return COMMIT.test(id.trim())
}

/** The first 7 characters of a commit id. */
export function shortCommit(id: string): string {
  return id.slice(0, 7)
}

/** Tags whose name or message contains `query`, case-insensitively. */
export function filterTags(tags: TagItem[], query: string): TagItem[] {
  const q = query.trim().toLowerCase()
  if (!q) return tags
  return tags.filter(
    (t) => t.name.toLowerCase().includes(q) || (t.message ?? '').toLowerCase().includes(q),
  )
}

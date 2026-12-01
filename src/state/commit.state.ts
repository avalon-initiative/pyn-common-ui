import { formatAgo } from '../utils/ago'
import type { RowTime } from './files.state'
import type { Commit, CommitPerson } from '../types/commit.types'

/** The author time, else the committer time for servers that predate it. */
export const authoredAt = (commit: Commit): string => commit.authored_at || commit.created_at

/** The committer when it is someone other than the author, compared by name and email. */
export function distinctCommitter(commit: Commit): CommitPerson | null {
  const c = commit.committer
  if (!c) return null
  const a = commit.author
  return c.name === a.name && c.email.toLowerCase() === a.email.toLowerCase() ? null : c
}

export const agoTime = (datetime: string, now: Date): RowTime => ({
  text: formatAgo(datetime, now),
  datetime,
  lease: false,
})

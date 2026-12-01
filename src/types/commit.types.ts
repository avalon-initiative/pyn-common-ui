import type { PublicIdentity } from './profile.types'
import type { Revision } from './repo.types'
import type { SignatureVerification } from './signature.types'

/** A commit's author or committer as written in it. */
export interface CommitPerson {
  name: string
  email: string
  /** Minutes east of UTC. */
  offset_minutes: number
}

/** One commit, as `GET /v1/repos/{owner}/{name}/commits/{commit}` returns it. */
export interface Commit {
  id: string
  /** Empty for a root commit, two for a merge. */
  parents: string[]
  tree?: string
  author: CommitPerson
  committer?: CommitPerson | null
  /** The author's account name now, when it was renamed after the commit. */
  author_current?: string | null
  author_public?: PublicIdentity | null
  /** The committer time. */
  created_at: string
  /** The author time; absent from servers that predate it. */
  authored_at?: string | null
  message: string
  revisions: Revision[]
  changeset?: string | null
  signature?: string | null
  verification?: SignatureVerification | null
}

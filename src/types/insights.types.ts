import type { PublicIdentity } from './profile.types'

/** Commits made in the seven days from `start`. */
export interface CommitWeek {
  start: string
  count: number
}

/** One account's commits in the counted window. */
export interface Contributor {
  account: string
  identity?: PublicIdentity | null
  commits: number
}

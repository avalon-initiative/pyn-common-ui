import { now } from './landing-data'
import type { Commit } from '../types/commit.types'
import type { RepoUsage } from '../types/usage.types'

const DAY_MS = 24 * 3_600_000

const commit = (n: number, user: string, display: string, daysAgo: number): Commit => ({
  id: n.toString(16).padStart(64, '0'),
  parents: [],
  author: { name: user, email: `${user}@example.com`, offset_minutes: 0 },
  author_public: { user, display_name: display },
  created_at: new Date(now.getTime() - daysAgo * DAY_MS).toISOString(),
  message: `Change ${n}`,
  revisions: [],
})

const AUTHORS = [
  ['jamie', 'Jamie Rivera'],
  ['alex', 'Alex Chen'],
  ['sam', 'Sam Okafor'],
] as const

/** Commits per week, oldest first, over the twelve weeks before `now`. */
const PER_WEEK = [2, 5, 3, 0, 4, 7, 6, 9, 5, 3, 8, 4]

export const insightCommits: Commit[] = PER_WEEK.flatMap((count, week) =>
  Array.from({ length: count }, (_, i) => {
    const n = week * 10 + i
    const [user, display] = AUTHORS[n % 5 < 2 ? 0 : n % 5 < 4 ? 1 : 2]!
    return commit(n, user, display, (PER_WEEK.length - week) * 7 - 1 - (i % 5))
  }),
)

export const insightUsage: RepoUsage = {
  repository: 'acme/castle-quest',
  repo_id: 'repo-acme-castle-quest',
  stored_bytes: 6 * 1024 ** 3,
  lfs_bytes: 1.5 * 1024 ** 3,
  files: 128,
  revisions: 940,
  storage_cap: 10 * 1024 ** 3,
}

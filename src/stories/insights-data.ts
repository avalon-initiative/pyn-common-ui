import { lock, now, summary } from './landing-data'
import type { Commit } from '../types/commit.types'
import type { RepoSummary } from '../types/tree.types'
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

export const about = {
  description: 'An action game about a haunted castle.',
  links: [{ name: 'Site', url: 'https://castle-quest.example.com' }],
  topics: ['unreal', 'game'],
  stars: 12,
  watching: 3,
  forks: 1,
  languages: [
    { name: 'C++', bytes: 812000 },
    { name: 'C#', bytes: 96000 },
    { name: 'Shell', bytes: 2000 },
  ],
}

const DEEP = 'Content/Characters/Heroes/Knight/Animations/Combat/Montages'

/** More locks and activity than the panels list, with paths long enough to be cut. */
export const busySummary: RepoSummary = {
  ...summary,
  locks: Array.from({ length: 14 }, (_, i) =>
    lock(`${DEEP}/AnimMontage_Knight_HeavyAttack_Combo_Variation_${i}.uasset`, 'alex', 60 + i),
  ),
  activity: Array.from({ length: 40 }, (_, i) => ({
    id: 100 - i,
    at: new Date(now.getTime() - i * 60_000).toISOString(),
    actor: 'jamie',
    action: 'checkin',
    path: `${DEEP}/Generated/${'VeryLongUnbrokenAssetName'.repeat(6)}_${i}.uasset`,
  })),
}

export const insightUsage: RepoUsage = {
  repository: 'acme/castle-quest',
  repo_id: 'repo-acme-castle-quest',
  stored_bytes: 6 * 1024 ** 3,
  lfs_bytes: 1.5 * 1024 ** 3,
  files: 128,
  revisions: 940,
  storage_cap: 10 * 1024 ** 3,
}

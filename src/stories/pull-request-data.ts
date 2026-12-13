import { diffFiles, lockedBinary } from './diff-data'
import { lock, now } from './landing-data'
import type { BranchOption } from '../types/branch.types'
import type {
  DiffDiscussion,
  PullCommit,
  PullEvent,
  PullRequest,
  PullRequestSummary,
  PullReviewStatus,
  PullThread,
} from '../types/pull-request.types'

const ago = (hours: number) => new Date(now.getTime() - hours * 3_600_000).toISOString()

export const jamie = { user: 'jamie', display_name: 'Jamie Park' }
export const sam = { user: 'sam', display_name: 'Sam Ortiz' }
export const riley = { user: 'riley', display_name: 'Riley Chen' }

export const openPull: PullRequest = {
  number: 42,
  title: 'Add level two and rebalance the tutorial',
  state: 'open',
  author: jamie,
  base: 'main',
  head: 'feature/level-two',
  opened_at: ago(12),
  comments: 3,
  review: 'requested',
  additions: 474,
  deletions: 468,
  commits: 3,
  changed_files: diffFiles.length,
  href: '/acme/castle-quest/pulls/42',
  outcome: 'merge',
  approvals: { approved: 0, required: 1 },
  threads: { resolved: 1, total: 2 },
  participants: [jamie, sam],
  body: `Adds **Level02** and trims the tutorial.

- New enemy waves in \`Source/\`
- Tutorial copy in \`docs/levels.md\`

| Level | Status |
| ----- | ------ |
| 01    | tuned  |
| 02    | new    |
`,
}

export const lockedPull: PullRequest = {
  ...openPull,
  locked: 1,
  locks: [
    lock('Content/Levels/Level01.umap', 'sam', 90),
    lock('Content/Levels/Level02.umap', 'jamie', 30),
  ],
}

export const severalLockedPull: PullRequest = {
  ...lockedPull,
  locked: 2,
  locks: [...lockedPull.locks!, lock('Content/Levels/Level03.umap', 'riley', 15)],
}

export const conflictedPull: PullRequest = {
  ...openPull,
  outcome: 'conflicted',
  conflicts: [
    { path: 'Cargo.lock', kind: 'content' },
    { path: 'docs/levels.md', kind: 'both_added' },
  ],
}

export const binaryConflictPull: PullRequest = {
  ...openPull,
  outcome: 'conflicted',
  conflicts: [
    { path: 'art/castle_wall.png', kind: 'binary', mode: 'shared', binary: true },
    { path: 'levels/castle.tscn', kind: 'content', mode: 'shared' },
    { path: 'Content/Maps/Arena.umap', kind: 'binary', mode: 'exclusive', binary: true },
  ],
}

export const mergedPull: PullRequest = {
  ...openPull,
  state: 'merged',
  merged_at: ago(2),
  merged_by: sam,
  review: 'approved',
}

export const closedPull: PullRequest = {
  ...openPull,
  state: 'closed',
  closed_at: ago(5),
  review: 'none',
}

export const draftPull: PullRequest = { ...openPull, draft: true, review: 'none' }

export const prBranches: BranchOption[] = [
  { name: 'main', isDefault: true, updatedAt: ago(3) },
  { name: 'feature/level-two', updatedAt: ago(12) },
  { name: 'fix/lease-timer', updatedAt: ago(30) },
  { name: 'feature/boss-arena', updatedAt: ago(70) },
]

export const emptyPull: PullRequest = {
  ...openPull,
  number: 43,
  title: 'Branch with no description',
  body: '',
  comments: 0,
  commits: 0,
  changed_files: 0,
  additions: 0,
  deletions: 0,
  review: 'none',
  approvals: undefined,
  threads: undefined,
  participants: [],
}

export const pullCommits: PullCommit[] = [
  {
    id: '210e2fe9a1b3c4d5e6f708192a3b4c5d6e7f8091',
    message: 'Add level two layout',
    author: jamie,
    committed_at: ago(12),
    href: '/acme/castle-quest/commit/210e2fe',
  },
  {
    id: '7a1c0d4e5f60718293a4b5c6d7e8f90a1b2c3d4e',
    message: 'Rebalance the tutorial waves',
    author: jamie,
    committed_at: ago(14),
  },
  {
    id: '9bb3a1c2d3e4f5061728394a5b6c7d8e9f0a1b2c',
    message: 'Notes for the level designers',
    author: sam,
    committed_at: ago(60),
  },
]

export const pullEvents: PullEvent[] = [
  {
    id: 'e1',
    kind: 'comment',
    actor: sam,
    at: ago(10),
    body: 'Level01 is locked on my side until tomorrow, please wait for the release.',
  },
  { id: 'e2', kind: 'closed', actor: riley, at: ago(6) },
  { id: 'e3', kind: 'reopened', actor: jamie, at: ago(5) },
]

export const mergedEvents: PullEvent[] = [
  ...pullEvents.slice(0, 1),
  { id: 'e4', kind: 'merged', actor: sam, at: ago(2) },
]

export const filesWithLock = diffFiles.map((f) =>
  f.path.endsWith('Level01.umap') ? lockedBinary('sam') : f,
)

const summary = (n: number, over: Partial<PullRequestSummary>): PullRequestSummary => ({
  ...openPull,
  number: n,
  href: `/acme/castle-quest/pulls/${n}`,
  ...over,
})

export const pullList: PullRequestSummary[] = [
  summary(42, {}),
  summary(41, {
    title: 'Fix the lease timer on slow connections',
    author: sam,
    opened_at: ago(30),
    comments: 0,
    review: 'none',
    draft: true,
    head: 'fix/lease-timer',
    additions: 12,
    deletions: 3,
  }),
  summary(40, {
    title: 'Lock the boss arena map',
    author: riley,
    opened_at: ago(70),
    comments: 7,
    review: 'changes_requested',
    locked: 2,
    head: 'feature/boss-arena',
  }),
  summary(39, {
    title: 'Update the README for contributors',
    state: 'merged',
    merged_at: ago(90),
    opened_at: ago(120),
    comments: 2,
    review: 'approved',
    head: 'docs/readme',
    additions: 30,
    deletions: 4,
  }),
  summary(38, {
    title: 'Try a different camera rig',
    state: 'closed',
    closed_at: ago(200),
    opened_at: ago(240),
    comments: 1,
    review: 'none',
    head: 'spike/camera',
  }),
]

export const reviewRule = {
  required_approvals: 2,
  dismiss_stale_approvals: false,
  block_on_requested_changes: true,
}

export const reviewStatus: PullReviewStatus = {
  rule: reviewRule,
  approvals: 1,
  stale_approvals: 0,
  changes_requested_by: [],
  reviewers: [
    { reviewer: sam, state: 'approve', review: 7, submitted_at: ago(3), stale: false },
    { reviewer: riley, state: 'comment', review: 8, submitted_at: ago(2), stale: true },
  ],
  requested_reviewers: [{ reviewer: { user: 'alex' }, requested_by: jamie, requested_at: ago(4) }],
  unresolved_threads: 1,
  blocked_by: 'pull_approvals_required',
}

export const changesRequestedStatus: PullReviewStatus = {
  ...reviewStatus,
  approvals: 0,
  changes_requested_by: [riley],
  reviewers: [
    { reviewer: riley, state: 'request_changes', review: 9, submitted_at: ago(1), stale: false },
  ],
  requested_reviewers: [],
  blocked_by: 'pull_changes_requested',
}

export const approvedStatus: PullReviewStatus = {
  ...reviewStatus,
  rule: { ...reviewRule, required_approvals: 1 },
  requested_reviewers: [],
  unresolved_threads: 0,
  blocked_by: null,
}

export const reviewedPull: PullRequest = {
  ...openPull,
  approvals: undefined,
  reviews: reviewStatus,
}

export const reviewEvents: PullEvent[] = [
  ...pullEvents.slice(0, 1),
  {
    id: 'r1',
    kind: 'review_requested',
    actor: jamie,
    at: ago(4),
    subject: { user: 'alex' },
  },
  {
    id: 'r2',
    kind: 'reviewed',
    actor: sam,
    at: ago(3),
    review_state: 'approve',
    review: 7,
    body: 'Looks good; the waves feel fair now.',
  },
  {
    id: 'r3',
    kind: 'reviewed',
    actor: riley,
    at: ago(2),
    review_state: 'request_changes',
    review: 9,
  },
  {
    id: 'r4',
    kind: 'review_dismissed',
    actor: jamie,
    at: ago(1),
    review: 9,
    subject: riley,
    body: 'Addressed in the latest push.',
  },
]

export const pullThreads: PullThread[] = [
  {
    id: 1,
    path: 'Cargo.lock',
    side: 'right',
    line: 22,
    original_line: 22,
    outdated: false,
    resolved: false,
    comments: [
      {
        id: 11,
        author: sam,
        body: 'Is the **3.0** bump on purpose?',
        created_at: ago(3),
        review: 7,
      },
      { id: 12, author: jamie, body: 'Yes, the new allocator needs it.', created_at: ago(2) },
    ],
  },
  {
    id: 2,
    path: 'Cargo.lock',
    side: 'left',
    line: 24,
    original_line: 24,
    outdated: false,
    resolved: true,
    resolved_by: jamie,
    resolved_at: ago(1),
    comments: [
      { id: 21, author: riley, body: 'Old checksum, fine to drop.', created_at: ago(5), review: 9 },
    ],
  },
  {
    id: 3,
    path: 'Cargo.lock',
    side: 'right',
    line: null,
    original_line: 240,
    outdated: true,
    resolved: false,
    comments: [{ id: 31, author: riley, body: 'This line moved.', created_at: ago(8), review: 9 }],
  },
]

export const discussion: DiffDiscussion = {
  threads: pullThreads,
  pending: [{ path: 'Cargo.lock', side: 'right', line: 24, body: 'Check this checksum too.' }],
  canComment: true,
  canReply: true,
  canResolve: true,
  me: 'jamie',
  owner: 'acme',
  name: 'castle-quest',
}

export const agentLockedPull: PullRequest = {
  ...openPull,
  locked: 1,
  locks: [{ ...lock('Content/Levels/Level01.umap', 'jamie', 90), agent: 'agent-1' }],
}

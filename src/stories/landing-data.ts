import type { LockInfo } from '../types/lock.types'
import type { RepoInfo } from '../types/repo.types'
import type { RepoSummary, TreeEntry, TreeListing } from '../types/tree.types'

export const now = new Date('2026-10-08T12:00:00Z')

export const repo: RepoInfo = {
  id: 'repo-acme-castle-quest',
  owner_id: 'owner-acme',
  owner: 'acme',
  name: 'castle-quest',
  visibility: 'private',
  lease_hours: 24,
  created_at: '2026-04-12T09:00:00Z',
}

const ago = (hours: number) => new Date(now.getTime() - hours * 3_600_000).toISOString()

export const lock = (path: string, owner: string, minutesLeft: number): LockInfo => ({
  path,
  owner,
  acquired_at: ago(1),
  expires_at: new Date(now.getTime() + minutesLeft * 60_000).toISOString(),
})

/** A lock as an outsider to a public repository sees it: no holder and no lease. */
export const outsiderLock = (path: string): LockInfo => ({ path })

const change = (
  id: number,
  path: string,
  author: string,
  message: string,
  hours: number,
  hash: string,
  mode: 'shared' | 'exclusive' = 'shared',
) => ({
  id,
  path,
  author,
  message,
  created_at: ago(hours),
  commit: hash.padEnd(64, '0'),
  mode,
})

export const rootEntries: TreeEntry[] = [
  {
    name: 'Content',
    path: 'Content',
    kind: 'folder',
    mode: 'mixed',
    last_change: change(
      61,
      'Content/Levels/Level01.umap',
      'jamie',
      'Level design changes',
      2,
      '3f9a1c07be',
      'exclusive',
    ),
  },
  {
    name: 'Config',
    path: 'Config',
    kind: 'folder',
    mode: 'exclusive',
    last_change: change(
      12,
      'Config/DefaultGame.ini',
      'alex',
      'Update production settings',
      3,
      'b72e04d9a1',
      'exclusive',
    ),
  },
  {
    name: 'Source',
    path: 'Source',
    kind: 'folder',
    mode: 'shared',
    last_change: change(
      382,
      'Source/Player.cpp',
      'taylor',
      'Refactor player controller',
      5,
      '9d41f6c2e8',
    ),
  },
  {
    name: 'Game.uproject',
    path: 'Game.uproject',
    kind: 'file',
    mode: 'shared',
    last_change: change(4, 'Game.uproject', 'alex', 'Update project settings', 5, '5c8ab3170f'),
  },
  {
    name: 'README.md',
    path: 'README.md',
    kind: 'file',
    mode: 'shared',
    last_change: change(2, 'README.md', 'jamie', 'Update readme', 26, 'e106d94b72'),
  },
  {
    name: 'Level02.umap',
    path: 'Level02.umap',
    kind: 'file',
    mode: 'exclusive',
    lock: lock('Level02.umap', 'bob', 15),
  },
]

export const rootListing: TreeListing = { path: '', entries: rootEntries }

export const folderListing: TreeListing = {
  path: 'Content/Levels',
  entries: [
    {
      name: 'Level01.umap',
      path: 'Content/Levels/Level01.umap',
      kind: 'file',
      mode: 'exclusive',
      last_change: change(
        61,
        'Content/Levels/Level01.umap',
        'jamie',
        'Level design changes',
        2,
        '3f9a1c07be',
        'exclusive',
      ),
      lock: lock('Content/Levels/Level01.umap', 'jamie', 222),
    },
    {
      name: 'Notes.md',
      path: 'Content/Levels/Notes.md',
      kind: 'file',
      mode: 'shared',
      last_change: change(
        3,
        'Content/Levels/Notes.md',
        'alex',
        'Add level notes',
        30,
        '2b6d80f4c9',
      ),
    },
  ],
}

export const summary: RepoSummary = {
  default_branch: 'main',
  files: 5,
  exclusive_files: 2,
  shared_files: 3,
  updated_at: ago(2),
  locks: [lock('Content/Levels/Level01.umap', 'jamie', 222), lock('Level02.umap', 'bob', 15)],
  activity: [
    { id: 9, at: ago(2), actor: 'jamie', action: 'checkout', path: 'Content/Levels/Level01.umap' },
    { id: 8, at: ago(2.5), actor: 'alex', action: 'checkin', path: 'Config/DefaultGame.ini' },
    { id: 7, at: ago(30), actor: 'taylor', action: 'release', path: 'Source/Player.cpp' },
  ],
}

/** About block at its limits: long words, a long link, twenty topics, many languages. */
export const longAbout = {
  description:
    'A very long description for a repository that keeps going well past what fits in the rail, ' +
    'with an unbroken identifier like CastleQuestHauntedCastleLevelStreamingSubsystemPrototype in it.',
  links: [
    {
      name: 'Building from source on Windows',
      url: 'https://castle-quest.example.com/docs/getting-started/building-from-source/windows-and-linux?ref=about-rail',
    },
    { name: 'Site', url: 'https://castle-quest.example.com' },
  ],
  topics: [
    'unreal',
    'game',
    'locking',
    'level-streaming-and-world-partition-experiments',
    'haunted-castle',
    'cpp',
    'blueprints',
    'shaders',
    'hlsl',
    'gamedev',
    'action',
    'single-player',
    'pyn',
    'binary-assets',
    'exclusive-checkout',
    'open-source',
    'windows',
    'linux',
    'steam-deck',
    'averyveryverylongtopicnamewithnohyphensatallthatkeepsgoing',
  ],
  stars: 123456,
  watching: 4321,
  forks: 987,
  languages: [
    { name: 'C++', bytes: 812000 },
    { name: 'C#', bytes: 96000 },
    { name: 'HLSL', bytes: 31000 },
    { name: 'Python', bytes: 9000 },
    { name: 'Objective-C++', bytes: 5000 },
    { name: 'Protocol Buffer', bytes: 3000 },
    { name: 'Shell', bytes: 2000 },
    { name: 'Makefile', bytes: 900 },
    { name: 'Dockerfile', bytes: 400 },
  ],
}

const hideLock = <T extends { lock?: LockInfo | null }>(e: T): T =>
  e.lock ? { ...e, lock: outsiderLock(e.lock.path) } : e

/** The landing page as an outsider to a public repository sees it. */
export const outsiderSummary: RepoSummary = {
  ...summary,
  locks: summary.locks.map((l) => outsiderLock(l.path)),
  activity: summary.activity.map((a) => ({ ...a, actor: undefined })),
}
export const outsiderRootListing: TreeListing = {
  path: '',
  entries: rootEntries.map(hideLock),
}

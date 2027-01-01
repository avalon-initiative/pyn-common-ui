import type { Meta, StoryObj } from '@storybook/vue3'
import PynHistory from '../components/PynHistory.vue'
import type { Revision } from '../types/repo.types'
import { aliciaIdentity } from './person-data'
import { pickerTags, viewedCommit } from './tags-page-data'
import { unknownKeySignature, verifiedSignature } from './signature-data'

const meta: Meta<typeof PynHistory> = {
  title: 'Repository/PynHistory',
  component: PynHistory,
  args: { now: new Date('2026-10-09T12:00:00Z') },
}
export default meta
type Story = StoryObj<typeof PynHistory>

const C = {
  restore: '2d1461c8a9f3b7e05c6d4a1b2c3d4e5f60718293a4b5c6d7e8f9a0b1c2d3e4f5',
  wall: '7b3e9a0c41d2f5e6a7b8c9d0e1f2a3b4c5d6e7f8091a2b3c4d5e6f708192a3b4',
  gate: 'c05f2e8d17a94b3c6d5e4f3a2b1c0d9e8f7a6b5c4d3e2f1a0b9c8d7e6f5a4b3c',
  lighting: '41a8d6e2b0c9f7e5d3c1b9a7f5e3d1c0b2a4968778695a4b3c2d1e0f9e8d7c6b',
  first: 'e9c7a5b3d1f0e2c4a6b8d0f2e4c6a8b0d2f4e6c8a0b2d4f6e8c0a2b4d6f8e0a2',
}

const revisions: Revision[] = [
  {
    id: 5,
    path: 'Content/Maps/Main.umap',
    author: 'alice',
    message: 'Restore r1',
    created_at: '2026-10-08T11:00:00Z',
    restored_from: 1,
    commit: C.restore,
    mode: 'exclusive',
  },
  {
    id: 4,
    path: 'Content/Textures/Wall.uasset',
    author: 'bob',
    message: 'Retouch the wall texture',
    created_at: '2026-10-08T09:30:00Z',
    commit: C.wall,
    mode: 'exclusive',
  },
  {
    id: 3,
    path: 'Source/Game.ts',
    author: 'alice',
    message: 'Spawn the player at the gate',
    created_at: '2026-10-07T16:20:00Z',
    commit: C.gate,
    mode: 'shared',
  },
  {
    id: 6,
    path: 'Source/Player.ts',
    author: 'alice',
    message: 'Spawn the player at the gate',
    created_at: '2026-10-07T16:20:00Z',
    commit: C.gate,
    mode: 'shared',
  },
  {
    id: 2,
    path: 'Content/Maps/Main.umap',
    author: 'bob',
    message: 'Add lighting',
    created_at: '2026-10-07T10:00:00Z',
    commit: C.lighting,
    mode: 'exclusive',
  },
  {
    id: 1,
    path: 'Content/Maps/Main.umap',
    author: 'alice',
    message: 'First pass',
    created_at: '2026-10-06T09:00:00Z',
    commit: C.first,
    mode: 'exclusive',
  },
]

const commitHref = (commit: string) => `/acme/castle-quest/commit/${commit}`

/** A commit touching only shared paths: hash only, no revision numbers. */
export const SharedOnly: Story = {
  args: { revisions: revisions.filter((r) => r.commit === C.gate), commitHref },
}
/** A commit touching only exclusive paths: each path shows its rN. */
export const ExclusiveOnly: Story = {
  args: {
    revisions: [
      { ...revisions[1]!, id: 8, commit: C.restore, message: 'Rework the castle walls' },
      {
        ...revisions[0]!,
        id: 7,
        commit: C.restore,
        message: 'Rework the castle walls',
        restored_from: null,
      },
    ],
    commitHref,
  },
}
/** One commit over shared and exclusive paths, including a restore. */
export const Mixed: Story = {
  args: {
    revisions: [
      { ...revisions[2]!, id: 9, commit: C.restore, message: 'Gate pass with the old map' },
      { ...revisions[0]!, commit: C.restore, message: 'Gate pass with the old map' },
    ],
    commitHref,
  },
}
/** A path converted to exclusive: its older shared rows show rN too, since restore names them. */
export const ConvertedPath: Story = {
  args: {
    path: 'Source/Game.ts',
    commitHref,
    revisions: [
      { ...revisions[2]!, id: 7, commit: C.restore, mode: 'exclusive', message: 'Lock the game' },
      revisions[2]!,
    ],
  },
}
/** Revisions from a server that predates commit ids: rN is the only id. */
export const WithoutCommits: Story = {
  args: { revisions: revisions.map((r) => ({ ...r, commit: undefined, mode: undefined })) },
}

/** Shared versions have no number and are named by their commit; exclusive ones keep rN. */
export const UnnumberedShared: Story = {
  args: {
    revisions: revisions.map((r) => (r.mode === 'shared' ? { ...r, id: null } : r)),
    commitHref,
  },
}
/** A commit with a body shows an arrow next to its title that expands the body. */
export const WithBody: Story = {
  args: {
    revisions: [
      {
        ...revisions[1],
        message:
          'Retouch the wall texture\n\nThe old tiling showed a seam at the corner.\nRegenerated mips as well.\n',
      },
      revisions[2],
    ],
  },
}

export const Repository: Story = { args: { revisions, hasMore: true } }
export const Filtered: Story = {
  args: { revisions: revisions.filter((r) => r.path.endsWith('.uasset')), filter: '*.uasset' },
}
export const OneFile: Story = {
  args: {
    revisions: revisions.filter((r) => r.path === 'Content/Maps/Main.umap'),
    path: 'Content/Maps/Main.umap',
  },
}
const mainHistory = revisions.filter((r) => r.path === 'Content/Maps/Main.umap')
const openRestore = ({ canvasElement }: { canvasElement: HTMLElement }) =>
  (canvasElement.querySelector('[data-restore]') as HTMLElement | null)?.click()
const restoreArgs = {
  revisions: mainHistory,
  path: 'Content/Maps/Main.umap',
  me: 'alice',
  restorable: (r: Revision) => r.id !== mainHistory[0]!.id,
}
/** The newest version has no Restore; older ones do. */
export const Restorable: Story = { args: restoreArgs }
export const RestorableInRepositoryView: Story = {
  args: { ...restoreArgs, revisions, path: undefined },
}
const openFiles = ({ canvasElement }: { canvasElement: HTMLElement }) =>
  (canvasElement.querySelector('[data-changed-files]') as HTMLElement | null)?.click()
const bigCommit: Revision[] = Array.from({ length: 1200 }, (_, i) => ({
  ...revisions[2]!,
  id: null,
  path: `Source/Imported/Module${Math.floor(i / 40)}/File${i}.ts`,
  message: 'Import the repository',
}))
/** A commit of over a thousand files stays one row. */
export const VeryLargeCommit: Story = { args: { revisions: [...bigCommit, ...revisions.slice(4)] } }
export const ChangedFilesOneFile: Story = {
  args: { revisions: [revisions[1]!], commitHref },
  play: openFiles,
}
export const ChangedFilesMany: Story = {
  args: { revisions: bigCommit, commitHref },
  play: openFiles,
}
export const ChangedFilesRestorable: Story = {
  args: {
    ...restoreArgs,
    path: undefined,
    commitHref,
    revisions: [
      { ...revisions[0]!, commit: C.gate },
      { ...revisions[2]! },
      { ...revisions[1]!, commit: C.gate, verification: verifiedSignature },
    ],
    restorable: (r: Revision) => r.mode === 'exclusive',
  },
  play: openFiles,
}
/** The page ends inside the commit, so more of it can be loaded. */
export const ChangedFilesPartlyLoaded: Story = {
  args: { revisions: bigCommit.slice(0, 50), hasMore: true },
  play: openFiles,
}
const cappedCommit: Story['args'] = {
  revisions: [...bigCommit.slice(0, 100), ...revisions.slice(4)],
  fileCounts: { [C.gate]: 1200, [C.lighting]: 1, [C.first]: 1 },
  hasMore: true,
  commitHref,
}
/** The server lists the first 100 files of a commit and says how many it changes. */
export const CappedCommit: Story = { args: cappedCommit }
export const ChangedFilesCapped: Story = { args: cappedCommit, play: openFiles }
/** The path is exclusive and free: the dialog says its lock is taken first. */
export const RestoreAsksFirst: Story = { args: restoreArgs, play: openRestore }
export const RestoreWhileLockedByOther: Story = {
  args: {
    ...restoreArgs,
    restoreLock: () => ({
      path: 'Content/Maps/Main.umap',
      owner: 'bob',
      expires_at: '2026-10-10T12:00:00Z',
    }),
  },
  play: openRestore,
}
export const RestoreWhileLockedByYou: Story = {
  args: {
    ...restoreArgs,
    restoreLock: () => ({
      path: 'Content/Maps/Main.umap',
      owner: 'alice',
      expires_at: '2026-10-10T12:00:00Z',
    }),
  },
  play: openRestore,
}
export const Restoring: Story = { args: { ...restoreArgs, restoring: true }, play: openRestore }
export const RestoreFailed: Story = {
  args: { ...restoreArgs, restoreError: 'Could not restore: the lock was taken a moment ago.' },
  play: openRestore,
}
export const Loading: Story = { args: { revisions: [], loading: true } }
export const Empty: Story = { args: { revisions: [] } }
export const NoMatch: Story = { args: { revisions: [], filter: '*.xyz' } }
export const BadPattern: Story = {
  args: { revisions, filter: '[', error: 'invalid pattern: unclosed character class' },
}

export const WithIdentities: Story = {
  args: {
    revisions: revisions.map((r, i) =>
      i === 0 ? { ...r, author_public: aliciaIdentity, author_current: 'alicia' } : r,
    ),
  },
}

export const Timeline: Story = {
  args: {
    revisions,
    title: 'History',
    branch: 'main',
    branches: [
      { name: 'main', isDefault: true, updatedAt: '2026-10-08T10:00:00Z' },
      { name: 'feature/levels', updatedAt: '2026-10-05T09:30:00Z' },
    ],
    branchesHref: '/acme/castle-quest/branches',
    users: ['alice', 'bob'],
    user: '',
    range: 'all',
    browseHref: (rev) => `/acme/castle-quest/tree/${rev.commit}`,
    commitHref,
  },
}
export const TimelineFiltered: Story = {
  args: {
    ...Timeline.args,
    revisions: revisions.filter((r) => r.author === 'bob'),
    user: 'bob',
    range: 'week',
  },
}
export const WithSignatures: Story = {
  args: {
    ...Timeline.args,
    revisions: revisions.map((r) =>
      r.id === 4
        ? { ...r, verification: verifiedSignature }
        : r.id === 3
          ? { ...r, verification: unknownKeySignature }
          : r,
    ),
  },
}
export const TimelineOneFile: Story = {
  args: {
    ...Timeline.args,
    revisions: revisions.filter((r) => r.path === 'Content/Maps/Main.umap'),
    path: 'Content/Maps/Main.umap',
  },
}
export const OnDefaultBranch: Story = {
  args: { ...Timeline.args, branch: undefined, newBranchButton: true },
}
export const TimelineWithTags: Story = {
  args: { ...Timeline.args, tags: pickerTags, tagsHref: '/acme/castle-quest/tags' },
}
export const TimelineOnATag: Story = {
  args: { ...TimelineWithTags.args, branch: 'v0.1.1', currentKind: 'tag' },
}
export const TimelineAtACommit: Story = {
  args: { ...TimelineWithTags.args, branch: viewedCommit, currentKind: 'commit' },
}

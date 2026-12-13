import type { Meta, StoryObj } from '@storybook/vue3'
import PynFileView from '../components/PynFileView.vue'
import { codeText, fileEntry, imageSrc, lockedEntry, readmeText, treeEntries } from './file-data'
import { now, outsiderLock } from './landing-data'
import { pickerTags, viewedCommit } from './tags-page-data'

const meta: Meta<typeof PynFileView> = {
  title: 'File/PynFileView',
  component: PynFileView,
  parameters: { layout: 'fullscreen' },
  args: {
    owner: 'acme',
    name: 'castle-quest',
    path: fileEntry.path,
    entry: fileEntry,
    me: 'jamie',
    now,
    body: { kind: 'code', text: codeText, language: 'typescript' },
  },
}
export default meta
type Story = StoryObj<typeof PynFileView>

export const Code: Story = {}
export const WithPolicyNote: Story = {
  args: {
    path: lockedEntry.path,
    entry: lockedEntry,
    body: { kind: 'binary' },
    note: 'Exclusive: matches rule "**/*.umap"',
  },
}
export const OwnLock: Story = {
  args: {
    path: lockedEntry.path,
    entry: { ...lockedEntry, lock: { ...lockedEntry.lock!, owner: 'jamie' } },
    body: { kind: 'binary' },
    releasable: true,
  },
}
export const Editable: Story = { args: { editable: true } }
export const EditBlocked: Story = {
  args: {
    path: lockedEntry.path,
    entry: lockedEntry,
    body: { kind: 'empty' },
    editable: true,
  },
}
const openRestore = ({ canvasElement }: { canvasElement: HTMLElement }) =>
  (canvasElement.querySelector('[data-restore]') as HTMLElement | null)?.click()
/** An older version in view: the app sets `restorable`. */
export const OlderVersion: Story = { args: { restorable: true, version: '2d1461c' } }
export const RestoreExclusive: Story = {
  args: {
    path: lockedEntry.path,
    entry: { ...lockedEntry, lock: null },
    body: { kind: 'binary' },
    restorable: true,
    version: '2d1461c',
  },
  play: openRestore,
}
export const RestoreLockedByOther: Story = {
  args: {
    path: lockedEntry.path,
    entry: lockedEntry,
    body: { kind: 'binary' },
    restorable: true,
    version: '2d1461c',
  },
  play: openRestore,
}
export const Restoring: Story = {
  args: { restorable: true, restoring: true },
  play: openRestore,
}
export const RestoreFailed: Story = {
  args: { restorable: true, restoreError: 'Could not restore. Try again.' },
  play: openRestore,
}
export const LinkedLines: Story = { args: { lines: { start: 2, end: 4 } } }
export const Markdown: Story = {
  args: { path: 'Source/Notes.md', body: { kind: 'markdown', text: readmeText } },
}
export const Image: Story = {
  args: { path: 'Source/logo.svg', body: { kind: 'image', src: imageSrc } },
}
export const Binary: Story = {
  args: { path: lockedEntry.path, entry: lockedEntry, body: { kind: 'binary' } },
}
export const TooLarge: Story = { args: { body: { kind: 'large' } } }
export const Empty: Story = { args: { body: { kind: 'empty' } } }
export const Loading: Story = { args: { body: null } }
export const Missing: Story = { args: { entry: null, missing: true, path: 'Source/gone.ts' } }
export const OnBranch: Story = {
  args: {
    branch: 'feature/levels',
    path: 'Source/Notes.md',
    body: { kind: 'markdown', text: readmeText },
  },
}

const panel = {
  tree: treeEntries,
  expanded: ['Source', 'Content'],
  branch: 'main',
  branches: [
    { name: 'main', isDefault: true, updatedAt: '2026-10-08T10:00:00Z' },
    { name: 'feature/levels', updatedAt: '2026-10-05T09:30:00Z' },
  ],
  branchesHref: '/acme/castle-quest/branches',
}

export const WithFilesPanel: Story = { args: panel }
export const PanelCollapsed: Story = { args: { ...panel, collapsed: true } }
export const PanelWithLockedFile: Story = {
  args: {
    ...panel,
    path: 'Content/Level02.umap',
    entry: { ...lockedEntry, path: 'Content/Level02.umap', name: 'Level02.umap' },
    body: { kind: 'binary' },
    creatable: true,
  },
}
export const PanelOnATag: Story = {
  args: {
    ...panel,
    branch: 'v0.1.1',
    currentKind: 'tag',
    tags: pickerTags,
    tagsHref: '/acme/castle-quest/tags',
  },
}
export const PanelAtACommit: Story = {
  args: { ...PanelOnATag.args, branch: viewedCommit, currentKind: 'commit' },
}
/** An outsider to a public repository sees the file is locked, but not by whom or for how long. */
export const LockedOutsider: Story = {
  args: {
    path: lockedEntry.path,
    entry: { ...lockedEntry, lock: outsiderLock(lockedEntry.path) },
    me: undefined,
    body: { kind: 'binary' },
  },
}
export const OwnLockRenewable: Story = {
  args: {
    path: lockedEntry.path,
    entry: { ...lockedEntry, lock: { ...lockedEntry.lock!, owner: 'jamie' } },
    body: { kind: 'binary' },
    releasable: true,
    renewable: true,
  },
}

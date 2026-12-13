import type { Meta, StoryObj } from '@storybook/vue3'
import PynMergeBox from '../components/PynMergeBox.vue'
import { now } from './landing-data'
import {
  binaryConflictPull,
  closedPull,
  conflictedPull,
  draftPull,
  agentLockedPull,
  lockedPull,
  mergedPull,
  openPull,
  changesRequestedStatus,
  reviewedPull,
  severalLockedPull,
} from './pull-request-data'

const meta: Meta<typeof PynMergeBox> = {
  title: 'Pull requests/PynMergeBox',
  component: PynMergeBox,
  args: { pull: openPull, me: 'jamie', now },
}
export default meta
type Story = StoryObj<typeof PynMergeBox>

export const ReviewRequested: Story = {}
export const Ready: Story = {
  args: { pull: { ...openPull, review: 'approved', approvals: { approved: 1, required: 1 } } },
}
export const LocksHeldByOthers: Story = { args: { pull: lockedPull } }
export const Conflicts: Story = { args: { pull: conflictedPull } }
export const Merged: Story = { args: { pull: mergedPull } }
export const Closed: Story = { args: { pull: closedPull } }
export const ReadOnlyViewer: Story = { args: { canMerge: false } }
export const Busy: Story = { args: { busy: true } }
export const Draft: Story = { args: { pull: draftPull } }
export const DraftReadOnly: Story = { args: { pull: draftPull, canMerge: false } }
/** The viewer's own agent holds the lock, so the merge is refused. */
export const OwnAgentLock: Story = { args: { pull: agentLockedPull, me: 'jamie' } }
export const ForceUnlock: Story = { args: { pull: lockedPull, canForceUnlock: true } }
export const ForceUnlockReason: Story = {
  args: { pull: lockedPull, canForceUnlock: true },
  play: ({ canvasElement }) =>
    canvasElement.querySelector<HTMLButtonElement>('[data-force]')!.click(),
}
export const ForceUnlockAll: Story = {
  args: { pull: severalLockedPull, canForceUnlock: true },
  play: ({ canvasElement }) =>
    canvasElement.querySelector<HTMLButtonElement>('[data-force-all]')!.click(),
}
export const ForceUnlockBusy: Story = {
  args: { pull: severalLockedPull, canForceUnlock: true, unlockBusy: true },
}
export const ForceUnlockError: Story = {
  args: {
    pull: severalLockedPull,
    canForceUnlock: true,
    unlockError: 'Could not unlock Content/Levels/Level03.umap: the lock changed hands.',
  },
}
export const LocksReadOnly: Story = { args: { pull: severalLockedPull, canMerge: false } }
export const NoReviewData: Story = {
  args: { pull: { ...openPull, approvals: undefined, threads: undefined } },
}
export const CommentsWithoutThreads: Story = {
  args: { pull: { ...openPull, comments: 3, threads: undefined } },
}
export const ReviewRequired: Story = { args: { pull: reviewedPull } }
export const ChangesRequested: Story = {
  args: { pull: { ...reviewedPull, reviews: changesRequestedStatus } },
}
export const MergeFailed: Story = { args: { error: 'The branch moved. Reload and merge again.' } }

const click = (selector: string) => (ctx: { canvasElement: HTMLElement }) =>
  ctx.canvasElement.querySelector<HTMLElement>(selector)!.click()
export const ConfirmMerge: Story = {
  args: { mergeMessage: "Merge branch 'castle-level' into main" },
  play: click('[data-merge]'),
}
export const ConfirmMergeEditable: Story = {
  args: { mergeMessage: "Merge branch 'castle-level' into main", messageEditable: true },
  play: click('[data-merge]'),
}
export const ConfirmMergeNoMessage: Story = { play: click('[data-merge]') }
export const MergedDeleteBranch: Story = { args: { pull: mergedPull, canDeleteBranch: true } }
export const MergedBranchBusy: Story = {
  args: { pull: mergedPull, canDeleteBranch: true, branchBusy: true },
}
export const MergedBranchDeleted: Story = {
  args: { pull: mergedPull, canDeleteBranch: true, branchDeleted: true },
}
export const MergedBranchError: Story = {
  args: {
    pull: mergedPull,
    canDeleteBranch: true,
    branchError: 'The branch is protected and cannot be deleted.',
  },
}
export const ConflictHelp: Story = {
  args: { pull: binaryConflictPull, policyHref: '#policy' },
  play: click('[data-conflict-help] summary'),
}
export const BinaryFileInSharedPath: Story = {
  args: { pull: binaryConflictPull, policyHref: '#policy' },
}
export const ConfirmFastForwardOnly: Story = {
  args: { mergeMessage: 'Not used', messageEditable: true, method: 'only' },
  play: click('[data-merge]'),
}

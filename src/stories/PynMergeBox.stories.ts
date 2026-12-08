import type { Meta, StoryObj } from '@storybook/vue3'
import PynMergeBox from '../components/PynMergeBox.vue'
import { now } from './landing-data'
import {
  closedPull,
  conflictedPull,
  draftPull,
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

import type { Meta, StoryObj } from '@storybook/vue3'
import PynDiffFile from '../components/PynDiffFile.vue'
import { addedFile, binaryFile, lockedBinary, lockfile, renamedFile, sourceFile } from './diff-data'
import { now } from './landing-data'
import { discussion } from './pull-request-data'

const meta: Meta<typeof PynDiffFile> = {
  title: 'Diff/PynDiffFile',
  component: PynDiffFile,
  parameters: { layout: 'padded' },
  args: { file: sourceFile, now, me: 'jamie' },
}
export default meta
type Story = StoryObj<typeof PynDiffFile>

export const Unified: Story = {}
export const Split: Story = { args: { layout: 'split' } }
export const WithExpandControls: Story = { args: { file: lockfile } }
export const Added: Story = { args: { file: addedFile } }
export const Renamed: Story = { args: { file: renamedFile } }
export const LoadDiff: Story = { args: { deferred: true } }
export const Binary: Story = { args: { file: binaryFile } }
export const LockHeldByOther: Story = { args: { file: lockedBinary('sam') } }
export const Viewed: Story = { args: { viewed: true, collapsed: true } }
export const WithThreads: Story = { args: { file: lockfile, discussion } }
export const SplitWithThreads: Story = { args: { file: lockfile, layout: 'split', discussion } }
export const Composing: Story = {
  args: {
    file: lockfile,
    discussion: {
      ...discussion,
      composing: { path: 'Cargo.lock', side: 'right', line: 21 },
    },
  },
}
export const Replying: Story = {
  args: { file: lockfile, discussion: { ...discussion, replying: 1 } },
}
export const ViewedNotTracked: Story = { args: { viewed: undefined } }
export const ViewedTrackedUnchecked: Story = { args: { viewed: false } }

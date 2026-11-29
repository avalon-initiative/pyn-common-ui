import type { Meta, StoryObj } from '@storybook/vue3'
import PynFileBar from '../components/PynFileBar.vue'
import { fileEntry, lockedEntry } from './file-data'
import { now } from './landing-data'
import { verifiedSignature } from './signature-data'

const meta: Meta<typeof PynFileBar> = {
  title: 'File/PynFileBar',
  component: PynFileBar,
  args: { owner: 'acme', name: 'castle-quest', me: 'jamie', now, entry: fileEntry },
}
export default meta
type Story = StoryObj<typeof PynFileBar>

export const Shared: Story = {}
export const WithNote: Story = {
  args: { entry: lockedEntry, note: 'Exclusive: matches rule "**/*.umap"' },
}
export const LockedByOther: Story = { args: { entry: lockedEntry } }
export const NoRevision: Story = {
  args: {
    entry: { ...lockedEntry, last_change: null, lock: { ...lockedEntry.lock!, owner: 'jamie' } },
  },
}
export const WithStatsAndLock: Story = {
  args: {
    entry: { ...lockedEntry, lock: null },
    stats: '9 lines · 196 B',
    lockable: true,
  },
}

export const WithCopy: Story = { args: { text: 'const answer = 42\n' } }
export const Signed: Story = {
  args: {
    entry: {
      ...fileEntry,
      last_change: { ...fileEntry.last_change!, verification: verifiedSignature },
    },
  },
}

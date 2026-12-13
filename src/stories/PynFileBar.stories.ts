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

export const OwnLock: Story = {
  args: {
    entry: { ...lockedEntry, lock: { ...lockedEntry.lock!, owner: 'jamie' } },
    releasable: true,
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
export const AtLockLimit: Story = {
  args: {
    entry: { ...lockedEntry, lock: null },
    lockable: true,
    lockLimit: {
      limit: 1,
      held: [
        { path: 'levels/forest.blend', href: '/acme/castle-quest/blob/main/levels/forest.blend' },
      ],
    },
  },
}
export const AtLockLimitSeveral: Story = {
  args: {
    entry: { ...lockedEntry, lock: null },
    lockable: true,
    lockLimit: {
      limit: 3,
      held: [
        { path: 'levels/forest.blend', href: '/acme/castle-quest/blob/main/levels/forest.blend' },
        { path: 'levels/cave.blend' },
        { path: 'art/hero.psd' },
      ],
      locksHref: '/acme/castle-quest/locks/mine',
    },
  },
}

const mine = { ...lockedEntry, lock: { ...lockedEntry.lock!, owner: 'jamie' } }
export const Renewable: Story = { args: { entry: mine, renewable: true, releasable: true } }
export const Renewing: Story = {
  args: { entry: mine, renewable: true, releasable: true, renewing: true },
}

export const OwnAgentLock: Story = {
  args: {
    entry: { ...lockedEntry, lock: { ...lockedEntry.lock!, owner: 'jamie', agent: 'agent-1' } },
    releasable: true,
    takeable: true,
  },
}

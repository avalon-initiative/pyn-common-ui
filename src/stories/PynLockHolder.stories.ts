import type { Meta, StoryObj } from '@storybook/vue3'
import PynLockHolder from '../components/PynLockHolder.vue'
import { lock, now } from './landing-data'

const meta: Meta<typeof PynLockHolder> = {
  title: 'Locks/PynLockHolder',
  component: PynLockHolder,
  args: { now, me: 'jamie' },
}
export default meta
type Story = StoryObj<typeof PynLockHolder>

export const LockedByOther: Story = { args: { lock: lock('Level02.umap', 'bob', 300) } }
export const LockedByMe: Story = { args: { lock: lock('Level02.umap', 'jamie', 300) } }
export const LockedByMyAgent: Story = {
  args: { lock: { ...lock('Level02.umap', 'jamie', 300), agent: 'agent-1' } },
}
export const FolderCount: Story = { args: { count: 3 } }
export const Unlocked: Story = { args: {} }
/** A public repository hides the holder from outsiders. */
export const LockedNameless: Story = {
  args: { lock: { ...lock('Level02.umap', '', 300), owner: undefined } },
}
/** An outsider to a public repository sees neither the holder nor the lease. */
export const LockedOutsider: Story = { args: { lock: { path: 'Level02.umap' } } }

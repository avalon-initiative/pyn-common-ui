import type { Meta, StoryObj } from '@storybook/vue3'
import PynLockList from '../components/PynLockList.vue'
import { cardNow, demoLocks } from './public-cards-data'

const meta: Meta<typeof PynLockList> = {
  title: 'Public/PynLockList',
  component: PynLockList,
  args: { locks: demoLocks, now: cardNow },
}
export default meta
type Story = StoryObj<typeof PynLockList>

export const Default: Story = {}
export const Mine: Story = { args: { me: 'jamie' } }
/** A viewer who may not see holders gets a lock icon in place of the avatar. */
export const HiddenHolders: Story = {
  args: { locks: demoLocks.map(({ path }) => ({ path })) },
}
export const Empty: Story = { args: { locks: [] } }

export const MineWithAgent: Story = {
  args: {
    me: 'alice',
    locks: demoLocks.map((l) => (l.owner === 'alice' ? { ...l, agent: 'agent-1' } : l)),
  },
}

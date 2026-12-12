import type { Meta, StoryObj } from '@storybook/vue3'
import PynPullStateChip from '../components/PynPullStateChip.vue'

const meta: Meta<typeof PynPullStateChip> = {
  title: 'Pyn/PynPullStateChip',
  component: PynPullStateChip,
}
export default meta
type Story = StoryObj<typeof PynPullStateChip>

export const Open: Story = { args: { state: 'open' } }
export const Draft: Story = { args: { state: 'open', draft: true } }
export const Merged: Story = { args: { state: 'merged' } }
export const Closed: Story = { args: { state: 'closed' } }

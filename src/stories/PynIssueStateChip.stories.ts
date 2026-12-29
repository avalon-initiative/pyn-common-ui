import type { Meta, StoryObj } from '@storybook/vue3'
import PynIssueStateChip from '../components/PynIssueStateChip.vue'

const meta: Meta<typeof PynIssueStateChip> = {
  title: 'Issues/PynIssueStateChip',
  component: PynIssueStateChip,
  parameters: { layout: 'padded' },
  args: { state: 'open' },
}
export default meta
type Story = StoryObj<typeof PynIssueStateChip>

export const Open: Story = {}
export const Completed: Story = { args: { state: 'closed', reason: 'completed' } }
export const NotPlanned: Story = { args: { state: 'closed', reason: 'not_planned' } }

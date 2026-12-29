import type { Meta, StoryObj } from '@storybook/vue3'
import PynIssueTypeChip from '../components/PynIssueTypeChip.vue'

const meta: Meta<typeof PynIssueTypeChip> = {
  title: 'Issues/PynIssueTypeChip',
  component: PynIssueTypeChip,
  args: { type: 'issue' },
}
export default meta
type Story = StoryObj<typeof PynIssueTypeChip>

export const Issue: Story = {}
export const Epic: Story = { args: { type: 'epic' } }
export const Task: Story = { args: { type: 'task' } }
export const Bug: Story = { args: { type: 'bug' } }
export const Unknown: Story = { args: { type: 'incident' } }

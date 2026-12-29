import type { Meta, StoryObj } from '@storybook/vue3'
import PynIssueStateButton from '../components/PynIssueStateButton.vue'

const meta: Meta<typeof PynIssueStateButton> = {
  title: 'Issues/PynIssueStateButton',
  component: PynIssueStateButton,
  parameters: { layout: 'padded' },
  args: { state: 'open' },
}
export default meta
type Story = StoryObj<typeof PynIssueStateButton>

export const Close: Story = {}
export const Reopen: Story = { args: { state: 'closed' } }

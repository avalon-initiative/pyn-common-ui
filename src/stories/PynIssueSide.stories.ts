import type { Meta, StoryObj } from '@storybook/vue3'
import PynIssueSide from '../components/PynIssueSide.vue'
import { issue, issueLabels } from './issue-data'

const meta: Meta<typeof PynIssueSide> = {
  title: 'Issues/PynIssueSide',
  component: PynIssueSide,
  parameters: { layout: 'padded' },
  args: { issue },
}
export default meta
type Story = StoryObj<typeof PynIssueSide>

export const ReadOnly: Story = {}
export const Editable: Story = { args: { canAssign: true, canLabel: true, labels: issueLabels } }

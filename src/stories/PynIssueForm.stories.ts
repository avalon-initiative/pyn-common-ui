import type { Meta, StoryObj } from '@storybook/vue3'
import PynIssueForm from '../components/PynIssueForm.vue'
import { milestones, orgMilestone } from './issue-data'

const meta: Meta<typeof PynIssueForm> = {
  title: 'Issues/PynIssueForm',
  component: PynIssueForm,
  parameters: { layout: 'padded' },
  args: { cancelable: true },
}
export default meta
type Story = StoryObj<typeof PynIssueForm>

export const Empty: Story = {}
export const TeamOnly: Story = { args: { canSetInternal: true, internal: true, milestones } }
export const Internal: Story = { args: { visibility: 'internal' } }
export const Failed: Story = { args: { error: 'Could not create the issue.' } }
export const OrganizationMilestone: Story = {
  args: {
    milestones: [...milestones, orgMilestone],
    milestone: 3,
    milestoneScope: 'organization',
  },
}

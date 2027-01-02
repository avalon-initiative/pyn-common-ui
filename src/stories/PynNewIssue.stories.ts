import type { Meta, StoryObj } from '@storybook/vue3'
import PynNewIssue from '../components/PynNewIssue.vue'
import { issueLabels, milestones } from './issue-data'
import { issueTemplates } from './issue-form-data'

const meta: Meta<typeof PynNewIssue> = {
  title: 'Issues/PynNewIssue',
  component: PynNewIssue,
  parameters: { layout: 'padded' },
  args: {
    viewer: { user: 'sam', display_name: 'Sam Rivera' },
    canChooseTemplate: true,
    canAssign: true,
    assigneeCandidates: ['alex', 'jamie', 'sam'],
    canLabel: true,
    labels: issueLabels,
    canMilestone: true,
    milestones,
  },
}
export default meta
type Story = StoryObj<typeof PynNewIssue>

export const Blank: Story = {}
export const FormTemplate: Story = { args: { template: issueTemplates[1] } }
export const EveryField: Story = { args: { template: issueTemplates[0] } }
export const TeamOnly: Story = { args: { canSetInternal: true, internal: true } }
export const Failed: Story = {
  args: { title: 'Crash on open', error: 'Could not create the issue.' },
}

import type { Meta, StoryObj } from '@storybook/vue3'
import PynIssueSide from '../components/PynIssueSide.vue'
import { issue, issueLabels, issueTeams, milestones, orgMilestone } from './issue-data'

const meta: Meta<typeof PynIssueSide> = {
  title: 'Issues/PynIssueSide',
  component: PynIssueSide,
  parameters: { layout: 'padded' },
  args: { issue, milestones },
}
export default meta
type Story = StoryObj<typeof PynIssueSide>

export const ReadOnly: Story = {}
export const Editable: Story = {
  args: { canAssign: true, canLabel: true, labels: issueLabels, canMilestone: true },
}
export const OrganizationMilestone: Story = {
  args: {
    issue: { ...issue, milestone: orgMilestone },
    milestones: [...milestones, orgMilestone],
    canMilestone: true,
  },
}
export const TeamAssignees: Story = {
  args: {
    issue: { ...issue, teamAssignees: issueTeams },
    teamCandidates: issueTeams,
    canAssign: true,
  },
}
export const TeamsOnly: Story = {
  args: { issue: { ...issue, assignees: [], teamAssignees: issueTeams.slice(0, 1) } },
}

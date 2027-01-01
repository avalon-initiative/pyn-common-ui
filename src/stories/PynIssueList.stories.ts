import type { Meta, StoryObj } from '@storybook/vue3'
import PynIssueList from '../components/PynIssueList.vue'
import { issueLabels, issueList, milestones, orgMilestone } from './issue-data'
import { now } from './landing-data'

const open = issueList.filter((i) => i.state === 'open')

const meta: Meta<typeof PynIssueList> = {
  title: 'Issues/PynIssueList',
  component: PynIssueList,
  parameters: { layout: 'padded' },
  args: {
    issues: open,
    count: open.length,
    counts: { open: 3, closed: 2 },
    labels: issueLabels,
    milestones,
    now,
    newHref: '/acme/castle-quest/issues/new',
  },
}
export default meta
type Story = StoryObj<typeof PynIssueList>

export const Open: Story = {}
export const ChipsTogether: Story = {
  args: {
    issues: [
      {
        ...open[0]!,
        type: 'bug',
        visibility: 'internal',
        labels: issueLabels.slice(0, 2),
        milestone: milestones[0],
      },
    ],
    count: 1,
  },
}
export const Closed: Story = {
  args: { status: 'closed', issues: issueList.filter((i) => i.state === 'closed'), count: 2 },
}
export const WithoutAssignees: Story = {
  args: { issues: open.map((i) => ({ ...i, assignees: undefined })) },
}
export const FilteredByLabel: Story = { args: { issues: [], count: 0, selectedLabel: 4 } }
export const FilterableByType: Story = { args: { types: ['epic', 'issue', 'task', 'bug'] } }
export const Empty: Story = {
  args: { issues: [], count: 0, counts: { open: 0, closed: 0 }, labels: [] },
}
export const Loading: Story = { args: { loading: true } }
export const Failed: Story = { args: { error: 'Could not load issues.' } }
export const Epics: Story = {
  args: { kind: 'epic', issues: open.map((i) => ({ ...i, type: 'epic' })) },
}
export const NoEpics: Story = {
  args: { kind: 'epic', issues: [], count: 0, counts: { open: 0, closed: 0 }, labels: [] },
}
export const Paged: Story = { args: { count: 75, page: 2, pageSize: 30 } }
export const Narrow: Story = {
  decorators: [() => ({ template: '<div style="width: 22rem"><story /></div>' })],
}
export const OrganizationMilestone: Story = {
  args: {
    issues: [{ ...open[0]!, milestone: orgMilestone }],
    count: 1,
    milestones: [...milestones, orgMilestone],
    selectedMilestone: 3,
    selectedMilestoneScope: 'organization',
  },
}

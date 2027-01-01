import type { Meta, StoryObj } from '@storybook/vue3'
import PynMyWorkList from '../components/PynMyWorkList.vue'
import { myIssues, myPulls, myTeamIssues, now } from './my-work-data'

const meta: Meta<typeof PynMyWorkList> = {
  title: 'Dashboard/PynMyWorkList',
  component: PynMyWorkList,
  args: { kind: 'issues', items: myIssues, total: 12, hasMore: true, now },
}
export default meta
type Story = StoryObj<typeof PynMyWorkList>

export const Issues: Story = {}
export const PullRequests: Story = {
  args: { kind: 'pulls', items: myPulls, total: 3, hasMore: false },
}
export const NoIssues: Story = { args: { items: [], total: 0, hasMore: false } }
export const NoPullRequests: Story = {
  args: { kind: 'pulls', items: [], total: 0, hasMore: false },
}
export const OpenAndClosed: Story = {
  args: {
    status: 'open',
    counts: { open: 12, closed: 4 },
    label: 'Milestone issues',
  },
}
export const NoClosedInAMilestone: Story = {
  args: {
    items: [],
    total: 0,
    hasMore: false,
    status: 'closed',
    counts: { open: 12, closed: 0 },
    label: 'Milestone issues',
    emptyDescription: 'Closed issues of this milestone show up here.',
  },
}
export const AssignedToMyTeams: Story = {
  args: { teamItems: myTeamIssues, teamTotal: 7, teamHasMore: true },
}
export const TeamIssuesFailed: Story = { args: { teamError: 'Could not load team issues.' } }
export const Loading: Story = { args: { loading: true } }
export const Failed: Story = { args: { error: 'Could not load your issues.' } }

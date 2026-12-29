import type { Meta, StoryObj } from '@storybook/vue3'
import PynIssuePage from '../components/PynIssuePage.vue'
import {
  changeEvents,
  issue,
  issueLabels,
  issueTimeline,
  milestones,
  subIssues,
} from './issue-data'
import { now } from './landing-data'

const meta: Meta<typeof PynIssuePage> = {
  title: 'Issues/PynIssuePage',
  component: PynIssuePage,
  parameters: { layout: 'padded' },
  args: {
    issue,
    timeline: issueTimeline,
    subIssues,
    milestones,
    owner: 'acme',
    name: 'castle-quest',
    now,
    canComment: true,
  },
}
export default meta
type Story = StoryObj<typeof PynIssuePage>

export const Reader: Story = {}
export const Team: Story = {
  args: {
    editable: true,
    editableComments: ['c1'],
    canClose: true,
    canAssign: true,
    assigneeCandidates: ['jamie', 'alex'],
    canLabel: true,
    labels: issueLabels,
    canMilestone: true,
    canEditSubIssues: true,
    canCreateSubIssue: true,
  },
}
export const Internal: Story = { args: { issue: { ...issue, visibility: 'internal' } } }
export const NotPlanned: Story = {
  args: {
    issue: { ...issue, state: 'closed', stateReason: 'not_planned' },
    canReopen: true,
    canComment: false,
    stateError: 'Could not reopen the issue.',
  },
}
export const NoDescription: Story = {
  args: {
    issue: { ...issue, body: '', labels: [], assignees: [], commentCount: 0 },
    timeline: [],
    subIssues: [],
  },
}
export const Narrow: Story = {
  args: { canClose: true },
  decorators: [() => ({ template: '<div style="width: 22rem"><story /></div>' })],
}
export const Moderation: Story = {
  args: {
    canPostInternal: true,
    canSetInternal: true,
    canClose: true,
    canAssign: true,
    assigneeCandidates: [{ user: 'jamie', display_name: 'Jamie Chen' }, { user: 'alex' }],
    deletableComments: ['c1', 'c2'],
  },
}
export const TeamOnlyComment: Story = {
  args: { canPostInternal: true, commentInternal: true, comment: 'Keep this between us.' },
}
export const ChangeEvents: Story = { args: { timeline: changeEvents } }

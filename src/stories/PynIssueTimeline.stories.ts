import type { Meta, StoryObj } from '@storybook/vue3'
import PynIssueTimeline from '../components/PynIssueTimeline.vue'
import { issueTimeline, teamEvents } from './issue-data'
import { now } from './landing-data'

const meta: Meta<typeof PynIssueTimeline> = {
  title: 'Issues/PynIssueTimeline',
  component: PynIssueTimeline,
  parameters: { layout: 'padded' },
  args: { entries: issueTimeline, owner: 'acme', name: 'castle-quest', now },
}
export default meta
type Story = StoryObj<typeof PynIssueTimeline>

export const Default: Story = {}
export const MoreToLoad: Story = { args: { hasMore: true, moreAt: 2, hiddenCount: 12 } }
export const TeamAssignments: Story = { args: { entries: teamEvents } }

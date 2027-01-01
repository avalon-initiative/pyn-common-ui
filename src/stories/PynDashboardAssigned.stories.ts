import type { Meta, StoryObj } from '@storybook/vue3'
import PynDashboardAssigned from '../components/PynDashboardAssigned.vue'
import { heldLocks, myIssues, myPulls, now } from './my-work-data'

const meta: Meta<typeof PynDashboardAssigned> = {
  title: 'Dashboard/PynDashboardAssigned',
  component: PynDashboardAssigned,
  args: { issues: myIssues, pulls: myPulls, locks: heldLocks, issueTotal: 12, now },
}
export default meta
type Story = StoryObj<typeof PynDashboardAssigned>

export const Everything: Story = {}
export const Empty: Story = { args: { issues: [], pulls: [], locks: [], issueTotal: 0 } }
export const Loading: Story = { args: { loading: true } }
export const Failed: Story = { args: { error: 'Could not load what is assigned to you.' } }

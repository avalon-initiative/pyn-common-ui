import type { Meta, StoryObj } from '@storybook/vue3'
import PynDashboardActivity from '../components/PynDashboardActivity.vue'
import { now, repoActivity } from './dashboard-data'

const meta: Meta<typeof PynDashboardActivity> = {
  title: 'Dashboard/PynDashboardActivity',
  component: PynDashboardActivity,
  args: { entries: repoActivity, now, viewAllHref: '/_/activity' },
}
export default meta
type Story = StoryObj<typeof PynDashboardActivity>

export const Default: Story = {}
export const Empty: Story = { args: { entries: [] } }
export const MorePages: Story = { args: { hasMore: true } }
export const LoadingMore: Story = { args: { hasMore: true, busy: true } }
export const Loading: Story = { args: { loading: true } }
export const Failed: Story = { args: { error: 'Could not load recent activity.' } }
/** A public repository hides the actors from outsiders. */
export const Nameless: Story = {
  args: {
    entries: repoActivity.map((e) => ({
      ...e,
      actor: undefined,
      actor_current: undefined,
      actor_public: undefined,
    })),
  },
}

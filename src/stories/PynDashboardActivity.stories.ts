import type { Meta, StoryObj } from '@storybook/vue3'
import PynDashboardActivity from '../components/PynDashboardActivity.vue'
import { now, pullActivity, repoActivity } from './dashboard-data'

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
/** One push of an edit and its merge, then a branch event with its commit linked. */
export const MergedAndLinked: Story = {
  args: {
    entries: [
      { ...repoActivity[1]!, id: 9, detail: 'r43: merge (push)' },
      { ...repoActivity[1]!, id: 8 },
      {
        ...repoActivity[0]!,
        id: 7,
        action: 'branch_created',
        path: null,
        detail: `feature/sky at ${'c9683a'.padEnd(64, '0')} (push)`,
      },
    ],
  },
}
/** A pull request event beside the other kinds. */
export const WithPull: Story = { args: { entries: [pullActivity, ...repoActivity] } }

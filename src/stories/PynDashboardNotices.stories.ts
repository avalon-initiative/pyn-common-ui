import type { Meta, StoryObj } from '@storybook/vue3'
import PynDashboardNotices from '../components/PynDashboardNotices.vue'
import { announcements, now } from './dashboard-data'

const meta: Meta<typeof PynDashboardNotices> = {
  title: 'Dashboard/PynDashboardNotices',
  component: PynDashboardNotices,
  args: {
    announcements,
    now,
    viewAllHref: '/_/notices',
    viewAllLabel: 'View all notices',
  },
}
export default meta
type Story = StoryObj<typeof PynDashboardNotices>

export const Default: Story = {}
export const Empty: Story = { args: { announcements: [] } }
export const Loading: Story = { args: { announcements: [], loading: true } }
/** A failed request shows the message and a Try again button that emits `retry`. */
export const ErrorState: Story = {
  args: { announcements: [], error: 'Could not load announcements.' },
}

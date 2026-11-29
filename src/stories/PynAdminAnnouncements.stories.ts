import type { Meta, StoryObj } from '@storybook/vue3'
import PynAdminAnnouncements from '../components/PynAdminAnnouncements.vue'
import { announcements, now } from './dashboard-data'

const meta: Meta<typeof PynAdminAnnouncements> = {
  title: 'Admin/PynAdminAnnouncements',
  component: PynAdminAnnouncements,
  args: { announcements, now },
}
export default meta
type Story = StoryObj<typeof PynAdminAnnouncements>

export const Default: Story = {}
export const Empty: Story = { args: { announcements: [] } }
export const Adding: Story = { args: { adding: true } }
export const Busy: Story = { args: { adding: true, busy: true } }
export const Failed: Story = { args: { adding: true, error: 'title must be 1 to 200 characters' } }
export const MorePages: Story = { args: { hasMore: true } }

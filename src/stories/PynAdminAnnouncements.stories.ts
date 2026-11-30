import type { Meta, StoryObj } from '@storybook/vue3'
import PynAdminAnnouncements from '../components/PynAdminAnnouncements.vue'
import { announcement, announcements, now } from './dashboard-data'

const meta: Meta<typeof PynAdminAnnouncements> = {
  title: 'Admin/PynAdminAnnouncements',
  component: PynAdminAnnouncements,
  args: {
    announcements,
    now,
    announcementHref: (a) => `/_/announcements/${a.id}`,
  },
}
export default meta
type Story = StoryObj<typeof PynAdminAnnouncements>

/** Expiry or "Never expires" per row, an Expired label, and Edit beside Remove. */
export const Default: Story = {}
export const Empty: Story = { args: { announcements: [] } }
/** The form opens with a 7-day expiry, which the request leaves to the server's default. */
export const Adding: Story = { args: { adding: true } }
export const Busy: Story = { args: { adding: true, busy: true } }
export const Failed: Story = { args: { adding: true, error: 'title must be 1 to 200 characters' } }
export const MorePages: Story = { args: { hasMore: true } }
/** Titles link to each announcement's own link when there is no page to open. */
export const ExternalLinks: Story = { args: { announcementHref: undefined } }
/** Pre-filled from the announcement read by id; the expiry is sent only once it changes. */
export const Editing: Story = { args: { editing: announcement } }
export const EditingNeverExpires: Story = {
  args: { editing: { ...announcements[1]!, body: 'Set per repository in **Settings**.' } },
}
export const EditingExpired: Story = { args: { editing: { ...announcements[2]!, body: null } } }

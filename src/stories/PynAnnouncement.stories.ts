import type { Meta, StoryObj } from '@storybook/vue3'
import PynAnnouncement from '../components/PynAnnouncement.vue'
import { announcement, announcements, now } from './dashboard-data'

const meta: Meta<typeof PynAnnouncement> = {
  title: 'Dashboard/PynAnnouncement',
  component: PynAnnouncement,
  args: { announcement, now, backHref: '/', backLabel: 'Dashboard' },
}
export default meta
type Story = StoryObj<typeof PynAnnouncement>

/** Markdown body, poster, expiry and link. */
export const Default: Story = {}
export const NoBodyNeverExpires: Story = { args: { announcement: announcements[1] } }
/** Only administrators can open an expired announcement. */
export const Expired: Story = {
  args: { announcement: { ...announcements[2]!, body: 'Open **Settings → Usage** to see it.' } },
}
export const Loading: Story = { args: { announcement: null, loading: true } }
export const ErrorState: Story = {
  args: { announcement: null, error: 'Announcement not found.' },
}
export const NoBackLink: Story = { args: { backHref: undefined } }

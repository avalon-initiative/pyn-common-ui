import type { Meta, StoryObj } from '@storybook/vue3'
import PynEmailAddresses from '../components/PynEmailAddresses.vue'
import { accountEmails } from './email-data'

const meta: Meta<typeof PynEmailAddresses> = {
  title: 'Shell/PynEmailAddresses',
  component: PynEmailAddresses,
  args: {
    emails: accountEmails,
  },
}
export default meta
type Story = StoryObj<typeof PynEmailAddresses>

export const Default: Story = {}
export const LinkSent: Story = { args: { sent: 'alice@new.example' } }
export const Empty: Story = { args: { emails: [] } }
export const AtLimit: Story = { args: { max: 3 } }
export const Adding: Story = { args: { adding: true } }
export const Refused: Story = {
  args: { adding: true, error: 'That address is not available.' },
}
export const Busy: Story = { args: { adding: true, busy: true } }

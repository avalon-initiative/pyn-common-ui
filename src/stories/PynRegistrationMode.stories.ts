import type { Meta, StoryObj } from '@storybook/vue3'
import PynRegistrationMode from '../components/PynRegistrationMode.vue'

const meta: Meta<typeof PynRegistrationMode> = {
  title: 'Admin/PynRegistrationMode',
  component: PynRegistrationMode,
  args: { registration: 'invite' },
}
export default meta
type Story = StoryObj<typeof PynRegistrationMode>

export const InviteOnly: Story = {}
export const Closed: Story = { args: { registration: 'closed' } }
export const OpenProtected: Story = {
  args: { registration: 'open', emailVerification: true, approval: false },
}
export const OpenUnprotected: Story = {
  args: { registration: 'open', emailVerification: false, approval: false },
}
export const Busy: Story = { args: { busy: true } }
export const Failed: Story = {
  args: { error: 'Confirm with a second factor first, then try again.' },
}

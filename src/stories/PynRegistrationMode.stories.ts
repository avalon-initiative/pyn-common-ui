import type { Meta, StoryObj } from '@storybook/vue3'
import PynRegistrationMode from '../components/PynRegistrationMode.vue'

const meta: Meta<typeof PynRegistrationMode> = {
  title: 'Admin/PynRegistrationMode',
  component: PynRegistrationMode,
  args: { registration: 'invite', protections: { email_verification: true, approval: false } },
}
export default meta
type Story = StoryObj<typeof PynRegistrationMode>

const none = { email_verification: false, approval: false }

export const InviteOnly: Story = {}
export const Closed: Story = { args: { registration: 'closed' } }
/** Choosing open shows in the confirmation that nothing protects sign-up. */
export const InviteOnlyUnprotected: Story = { args: { protections: none } }
export const OpenProtected: Story = { args: { registration: 'open' } }
export const OpenUnprotected: Story = { args: { registration: 'open', protections: none } }
export const ProtectionsUnknown: Story = { args: { protections: undefined } }
export const Busy: Story = { args: { busy: true } }
export const Failed: Story = {
  args: { error: 'Confirm with a second factor first, then try again.' },
}

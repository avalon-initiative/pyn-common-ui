import type { Meta, StoryObj } from '@storybook/vue3'
import PynDeviceApproval from '../components/PynDeviceApproval.vue'
import { deviceNow, deviceRequest } from './device-approval-data'

const meta: Meta<typeof PynDeviceApproval> = {
  title: 'Account/PynDeviceApproval',
  component: PynDeviceApproval,
  args: { now: deviceNow },
}
export default meta
type Story = StoryObj<typeof PynDeviceApproval>

/** The `/login/device` page: the code is always typed, never prefilled. */
export const EnterCode: Story = {}
export const CheckingCode: Story = { args: { busy: true } }
export const CodeNotFound: Story = {
  args: { error: 'No sign-in request has that code. Check the code in the terminal.' },
}
export const CodeExpired: Story = {
  args: { error: 'That code has expired. Start the sign-in again on the device.' },
}
/** The request found for the code, seen from the same IP address. */
export const Request: Story = { args: { request: deviceRequest, viewerIp: '203.0.113.24' } }
/** The request came from another IP address than the viewer's. */
export const IpMismatch: Story = { args: { request: deviceRequest, viewerIp: '198.51.100.7' } }
export const NoHostname: Story = { args: { request: { ...deviceRequest, hostname: null } } }
export const RequestPastExpiry: Story = {
  args: { request: deviceRequest, now: new Date('2026-12-01T12:10:00Z') },
}
export const ApproveFailed: Story = {
  args: { request: deviceRequest, error: 'Approving needs a fresh second-factor check.' },
}
export const Busy: Story = { args: { request: deviceRequest, busy: true } }
export const Approved: Story = { args: { result: 'approved' } }
export const Denied: Story = { args: { result: 'denied' } }
export const Expired: Story = { args: { result: 'expired' } }
/** A host replaces the default logo through the `logo` slot. */
export const CustomLogo: Story = {
  render: (args) => ({
    components: { PynDeviceApproval },
    setup: () => ({ args }),
    template:
      '<PynDeviceApproval v-bind="args"><template #logo><strong>Acme Code</strong></template></PynDeviceApproval>',
  }),
}

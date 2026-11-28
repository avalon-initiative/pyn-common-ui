import type { Meta, StoryObj } from '@storybook/vue3'
import PynEmailStatus from '../components/PynEmailStatus.vue'

const meta: Meta<typeof PynEmailStatus> = {
  title: 'Admin/PynEmailStatus',
  component: PynEmailStatus,
  args: { mailer: 'smtp', verification: true },
}
export default meta
type Story = StoryObj<typeof PynEmailStatus>

export const Smtp: Story = {}
export const SmtpWithoutVerification: Story = { args: { verification: false } }
export const LogOnly: Story = { args: { mailer: 'log' } }
export const NoMailer: Story = { args: { mailer: 'none', verification: false } }

const now = new Date('2026-11-28T12:00:00Z')
const delivery = {
  now,
  canTest: true,
  lastCheck: { at: '2026-11-28T09:00:00Z' },
  lastFailure: null,
  lastSentAt: '2026-11-28T11:00:00Z',
}
/** Delivery facts and the test action in the same panel. */
export const WithDelivery: Story = { args: delivery }
export const NotCheckedYet: Story = {
  args: { ...delivery, lastCheck: null, lastSentAt: null },
}
export const Failing: Story = {
  args: {
    ...delivery,
    lastCheck: { at: '2026-11-28T09:00:00Z', error: 'Authentication rejected by the server.' },
    lastFailure: { at: '2026-11-28T10:30:00Z', error: '550 Mailbox unavailable' },
  },
}
export const Testing: Story = { args: { ...delivery, testing: true } }
export const TestDelivered: Story = { args: { ...delivery, testResult: { delivered: true } } }
export const TestFailed: Story = {
  args: {
    ...delivery,
    testResult: { delivered: false, error: 'Connection refused by smtp.example.com:587' },
  },
}

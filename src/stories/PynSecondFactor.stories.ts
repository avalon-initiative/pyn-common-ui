import type { Meta, StoryObj } from '@storybook/vue3'
import PynSecondFactor from '../components/PynSecondFactor.vue'

const meta: Meta<typeof PynSecondFactor> = {
  title: 'Account/PynSecondFactor',
  component: PynSecondFactor,
}
export default meta
type Story = StoryObj<typeof PynSecondFactor>

/** Authenticator code and recovery code. */
export const Default: Story = {}
/** Authenticator code, passkey and recovery code. */
export const WithPasskeys: Story = { args: { passkeys: true } }
/** An authenticator-only account: no passkey offered. */
export const AuthenticatorOnly: Story = { args: { methods: ['totp', 'recovery'] } }
/** A passkey-only account: the passkey is the first step. */
export const PasskeyOnly: Story = { args: { methods: ['passkey', 'recovery'] } }
export const WrongCode: Story = { args: { error: 'That code is not right.' } }
export const CustomHints: Story = {
  args: {
    passkeys: true,
    recoveryHint: 'Use one of the ten codes you saved when you set this up.',
    helpHint: 'Lost every factor? An administrator of this server can help.',
  },
}
export const Busy: Story = { args: { passkeys: true, busy: true } }

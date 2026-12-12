import type { Meta, StoryObj } from '@storybook/vue3'
import PynDialog from '../components/PynDialog.vue'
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
/** The dialog shape: the dialog supplies the title, and the card is flat. */
export const InDialog: Story = {
  args: { compact: true, passkeys: true },
  render: (args) => ({
    components: { PynDialog, PynSecondFactor },
    setup: () => ({ args }),
    template: `<PynDialog open title="Verify it is you"><PynSecondFactor v-bind="args" /></PynDialog>`,
  }),
}
/** In a dialog that titles itself: no page mark or heading. */
export const Compact: Story = { args: { compact: true, passkeys: true } }
export const CompactCancelLabel: Story = {
  args: { compact: true, passkeys: true, cancelLabel: 'Not now' },
}
export const CompactWrongCode: Story = { args: { compact: true, error: 'That code is not right.' } }
export const CompactBusy: Story = { args: { compact: true, passkeys: true, busy: true } }
export const NoUsableMethod: Story = {
  args: { methods: [], helpHint: 'Lost every factor? An administrator of this server can help.' },
}
export const CompactNoUsableMethod: Story = {
  args: { methods: [], compact: true, helpHint: 'Lost every factor? An administrator can help.' },
}
export const Busy: Story = { args: { passkeys: true, busy: true } }

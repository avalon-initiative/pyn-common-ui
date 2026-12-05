import type { Meta, StoryObj } from '@storybook/vue3'
import PynRecoveryCodes from '../components/PynRecoveryCodes.vue'
import { recoveryCodes, shortRecoveryCodes } from './two-factor-data'
import { failCopy } from './copy-failure'

const meta: Meta<typeof PynRecoveryCodes> = {
  title: 'Account/PynRecoveryCodes',
  component: PynRecoveryCodes,
}
export default meta
type Story = StoryObj<typeof PynRecoveryCodes>

export const Default: Story = { args: { codes: recoveryCodes } }
export const ShortCodes: Story = { args: { codes: shortRecoveryCodes } }
export const Narrow: Story = {
  args: { codes: recoveryCodes },
  decorators: [() => ({ template: '<div style="max-width: 18rem"><story /></div>' })],
}
export const CopyFailed: Story = {
  args: { codes: recoveryCodes },
  play: ({ canvasElement }) => failCopy(canvasElement, 'Copy'),
}

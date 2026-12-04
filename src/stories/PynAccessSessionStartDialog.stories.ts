import type { Meta, StoryObj } from '@storybook/vue3'
import PynAccessSessionStartDialog from '../components/PynAccessSessionStartDialog.vue'

const meta: Meta<typeof PynAccessSessionStartDialog> = {
  title: 'Admin/PynAccessSessionStartDialog',
  component: PynAccessSessionStartDialog,
  args: { open: true, user: 'alice' },
}
export default meta
type Story = StoryObj<typeof PynAccessSessionStartDialog>

export const Open: Story = {}
export const Starting: Story = { args: { busy: true } }
export const Refused: Story = { args: { error: 'that account is not active' } }

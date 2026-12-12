import type { Meta, StoryObj } from '@storybook/vue3'
import PynDismissButton from '../components/PynDismissButton.vue'

const meta: Meta<typeof PynDismissButton> = {
  title: 'Pyn/PynDismissButton',
  component: PynDismissButton,
}
export default meta
type Story = StoryObj<typeof PynDismissButton>

export const Default: Story = {}
export const CustomLabel: Story = { args: { label: 'Dismiss notification' } }

import type { Meta, StoryObj } from '@storybook/vue3'
import PynPrice from '../components/PynPrice.vue'

const meta: Meta<typeof PynPrice> = {
  title: 'Public/PynPrice',
  component: PynPrice,
  args: { amount: '$X', unit: 'per month', note: 'Billed monthly' },
}
export default meta
type Story = StoryObj<typeof PynPrice>

export const Default: Story = {}
export const Offer: Story = { args: { amount: '$X', regular: '$Y' } }
export const AmountOnly: Story = { args: { unit: undefined, note: undefined } }

import type { Meta, StoryObj } from '@storybook/vue3'
import PynLoadMore from '../components/PynLoadMore.vue'

const meta: Meta<typeof PynLoadMore> = {
  title: 'Lists/PynLoadMore',
  component: PynLoadMore,
}
export default meta
type Story = StoryObj<typeof PynLoadMore>

export const Default: Story = {}
export const Busy: Story = { args: { busy: true } }
export const CustomLabel: Story = { args: { label: 'Load older events' } }

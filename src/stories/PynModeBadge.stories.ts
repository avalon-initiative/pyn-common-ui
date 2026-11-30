import type { Meta, StoryObj } from '@storybook/vue3'
import PynModeBadge from '../components/PynModeBadge.vue'

const meta: Meta<typeof PynModeBadge> = { title: 'Locks/PynModeBadge', component: PynModeBadge }
export default meta
type Story = StoryObj<typeof PynModeBadge>

export const Shared: Story = { args: { mode: 'shared' } }
export const Exclusive: Story = { args: { mode: 'exclusive' } }
export const Mixed: Story = { args: { mode: 'mixed' } }

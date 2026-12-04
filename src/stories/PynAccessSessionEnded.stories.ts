import type { Meta, StoryObj } from '@storybook/vue3'
import PynAccessSessionEnded from '../components/PynAccessSessionEnded.vue'

const meta: Meta<typeof PynAccessSessionEnded> = {
  title: 'Admin/PynAccessSessionEnded',
  component: PynAccessSessionEnded,
  args: { user: 'alice' },
}
export default meta
type Story = StoryObj<typeof PynAccessSessionEnded>

export const Ended: Story = {}
export const Returning: Story = { args: { busy: true } }
export const Failed: Story = { args: { error: 'Could not reach the server.' } }

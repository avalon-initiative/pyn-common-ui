import type { Meta, StoryObj } from '@storybook/vue3'
import PynRowTime from '../components/PynRowTime.vue'

const meta: Meta<typeof PynRowTime> = {
  title: 'Pyn/PynRowTime',
  component: PynRowTime,
}
export default meta
type Story = StoryObj<typeof PynRowTime>

export const LastChanged: Story = {
  args: { time: { text: '2 hours ago', datetime: '2026-10-08T10:00:00Z', lease: false } },
}
export const LeaseEnds: Story = {
  args: { time: { text: 'in 30 minutes', datetime: '2026-10-08T12:30:00Z', lease: true } },
}
export const NoTime: Story = { args: { time: null } }

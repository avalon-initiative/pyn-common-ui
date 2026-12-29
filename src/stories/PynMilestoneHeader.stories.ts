import type { Meta, StoryObj } from '@storybook/vue3'
import PynMilestoneHeader from '../components/PynMilestoneHeader.vue'
import { milestones } from './issue-data'
import { now } from './landing-data'

const meta: Meta<typeof PynMilestoneHeader> = {
  title: 'Issues/PynMilestoneHeader',
  component: PynMilestoneHeader,
  parameters: { layout: 'padded' },
  args: { milestone: milestones[0], now },
}
export default meta
type Story = StoryObj<typeof PynMilestoneHeader>

export const Reader: Story = {}
export const Editor: Story = { args: { canEdit: true } }
export const Editing: Story = { args: { canEdit: true, editing: true } }
export const Closed: Story = {
  args: { canEdit: true, milestone: milestones[2], stateError: 'Could not reopen the milestone.' },
}
export const Narrow: Story = {
  args: { canEdit: true },
  decorators: [() => ({ template: '<div style="width: 22rem"><story /></div>' })],
}

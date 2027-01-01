import type { Meta, StoryObj } from '@storybook/vue3'
import PynMilestoneList from '../components/PynMilestoneList.vue'
import { milestones } from './issue-data'
import { now } from './landing-data'

const meta: Meta<typeof PynMilestoneList> = {
  title: 'Issues/PynMilestoneList',
  component: PynMilestoneList,
  parameters: { layout: 'padded' },
  args: {
    milestones: milestones.filter((m) => m.state === 'open'),
    counts: { open: 2, closed: 1 },
    now,
  },
}
export default meta
type Story = StoryObj<typeof PynMilestoneList>

export const Reader: Story = {}
export const Editor: Story = { args: { canEdit: true } }
export const Editing: Story = { args: { canEdit: true, editing: 3 } }
export const Closed: Story = {
  args: {
    canEdit: true,
    status: 'closed',
    milestones: milestones.filter((m) => m.state === 'closed'),
    stateError: 'Could not reopen the milestone.',
  },
}
export const Empty: Story = { args: { milestones: [], counts: { open: 0, closed: 0 } } }
export const Loading: Story = { args: { loading: true } }
export const Failed: Story = { args: { error: 'Could not load milestones.' } }
export const Narrow: Story = {
  args: { canEdit: true, hasMore: true },
  decorators: [() => ({ template: '<div style="width: 22rem"><story /></div>' })],
}
export const EmptyForAnOrganization: Story = {
  args: {
    milestones: [],
    counts: { open: 0, closed: 0 },
    emptyDescription: 'Milestones shared by the repositories of this organization show up here.',
  },
}

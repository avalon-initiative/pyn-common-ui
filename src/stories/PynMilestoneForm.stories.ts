import type { Meta, StoryObj } from '@storybook/vue3'
import PynMilestoneForm from '../components/PynMilestoneForm.vue'
import { milestones } from './issue-data'

const meta: Meta<typeof PynMilestoneForm> = {
  title: 'Issues/PynMilestoneForm',
  component: PynMilestoneForm,
  parameters: { layout: 'padded' },
  args: { submitLabel: 'Create milestone' },
}
export default meta
type Story = StoryObj<typeof PynMilestoneForm>

export const New: Story = {}
export const Editing: Story = { args: { milestone: milestones[0], submitLabel: 'Save changes' } }
export const Failed: Story = {
  args: { titleError: 'That title is taken.', error: 'Could not save the milestone.' },
}

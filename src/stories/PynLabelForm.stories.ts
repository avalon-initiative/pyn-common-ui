import type { Meta, StoryObj } from '@storybook/vue3'
import PynLabelForm from '../components/PynLabelForm.vue'
import { issueLabels } from './issue-data'

const meta: Meta<typeof PynLabelForm> = {
  title: 'Issues/PynLabelForm',
  component: PynLabelForm,
  parameters: { layout: 'padded' },
  args: { submitLabel: 'Create label' },
}
export default meta
type Story = StoryObj<typeof PynLabelForm>

export const New: Story = {}
export const Editing: Story = { args: { label: issueLabels[0], submitLabel: 'Save changes' } }
export const Rejected: Story = {
  args: { label: issueLabels[0], nameError: 'A label with this name exists.' },
}

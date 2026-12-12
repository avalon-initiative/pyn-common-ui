import type { Meta, StoryObj } from '@storybook/vue3'
import PynEventTypesField from '../components/PynEventTypesField.vue'

const options = [
  { value: 'push', label: 'Push' },
  { value: 'pull_request', label: 'Pull request' },
]

const meta: Meta<typeof PynEventTypesField> = {
  title: 'Pyn/PynEventTypesField',
  component: PynEventTypesField,
  args: { modelValue: [] },
}
export default meta
type Story = StoryObj<typeof PynEventTypesField>

export const Choices: Story = { args: { options, modelValue: ['push'] } }
export const TextFallback: Story = { args: { modelValue: ['push'] } }
export const Loading: Story = { args: { loading: true } }
export const LoadError: Story = { args: { error: 'Could not load event types.' } }

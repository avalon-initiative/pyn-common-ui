import type { Meta, StoryObj } from '@storybook/vue3'
import PynSelect from '../components/PynSelect.vue'
import { topics } from './public-page-data'

const meta: Meta<typeof PynSelect> = {
  title: 'Forms/PynSelect',
  component: PynSelect,
  args: { label: 'Topic', options: topics, modelValue: 'general' },
  decorators: [() => ({ template: '<div style="max-width: 32rem"><story /></div>' })],
}
export default meta
type Story = StoryObj<typeof PynSelect>

export const Default: Story = {}
export const Placeholder: Story = {
  args: { modelValue: '', placeholder: 'Choose a topic', required: true },
}
export const WithHelp: Story = { args: { help: 'Pick the closest match.' } }
export const Error: Story = {
  args: { modelValue: '', placeholder: 'Choose a topic', required: true, error: 'Pick a topic.' },
}
export const Disabled: Story = { args: { disabled: true } }

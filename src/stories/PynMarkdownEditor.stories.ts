import type { Meta, StoryObj } from '@storybook/vue3'
import PynMarkdownEditor from '../components/PynMarkdownEditor.vue'

const meta: Meta<typeof PynMarkdownEditor> = {
  title: 'Issues/PynMarkdownEditor',
  component: PynMarkdownEditor,
  args: { label: 'Description', placeholder: 'Type your description here…' },
  decorators: [() => ({ template: '<div style="max-width: 48rem"><story /></div>' })],
}
export default meta
type Story = StoryObj<typeof PynMarkdownEditor>

export const Empty: Story = {}
export const Typed: Story = {
  args: { modelValue: '### Steps\n\n- [ ] Open **Level02**', help: 'Markdown is supported.' },
}
export const Invalid: Story = { args: { required: true, error: 'This field is required.' } }
export const Disabled: Story = { args: { disabled: true, modelValue: 'Posting this.' } }

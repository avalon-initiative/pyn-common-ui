import type { Meta, StoryObj } from '@storybook/vue3'
import { ref } from 'vue'
import PynTextEditor from '../components/PynTextEditor.vue'
import { editorCode, editorPolicy } from './file-editor-data'

const meta: Meta<typeof PynTextEditor> = {
  title: 'File/PynTextEditor',
  component: PynTextEditor,
  args: { text: editorCode, label: 'File contents', tabIndents: true },
  render: (args) => ({
    components: { PynTextEditor },
    setup: () => ({ args, text: ref(args.text) }),
    template: '<PynTextEditor v-bind="args" v-model:text="text" />',
  }),
}
export default meta
type Story = StoryObj<typeof PynTextEditor>

export const Plain: Story = {}
export const Toml: Story = { args: { text: editorPolicy, highlight: 'toml' } }
export const ReadOnly: Story = { args: { readonly: true } }

import type { Meta, StoryObj } from '@storybook/vue3'
import PynEditableTitle from '../components/PynEditableTitle.vue'

const meta: Meta<typeof PynEditableTitle> = {
  title: 'Forms/PynEditableTitle',
  component: PynEditableTitle,
  parameters: { layout: 'padded' },
  args: { title: 'Drawbridge texture is missing', editable: true },
}
export default meta
type Story = StoryObj<typeof PynEditableTitle>

export const Default: Story = {}

import type { Meta, StoryObj } from '@storybook/vue3'
import PynCopyButton from '../components/PynCopyButton.vue'
import { failCopy } from './copy-failure'

const meta: Meta<typeof PynCopyButton> = {
  title: 'Primitives/PynCopyButton',
  component: PynCopyButton,
  args: { text: 'pyn_3f9c0d5b7a1e48d2', name: 'Copy token' },
}
export default meta
type Story = StoryObj<typeof PynCopyButton>

export const Default: Story = {}
export const CopyFailed: Story = {
  play: ({ canvasElement }) => failCopy(canvasElement, 'Copy'),
}

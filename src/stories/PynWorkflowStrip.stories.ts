import type { Meta, StoryObj } from '@storybook/vue3'
import PynWorkflowStrip from '../components/PynWorkflowStrip.vue'
import { workflowSteps } from './platform-data'

const meta: Meta<typeof PynWorkflowStrip> = {
  title: 'Public/PynWorkflowStrip',
  component: PynWorkflowStrip,
  args: { steps: workflowSteps, label: 'Working on a locked file' },
}
export default meta
type Story = StoryObj<typeof PynWorkflowStrip>

export const Default: Story = {}
export const ThreeSteps: Story = { args: { steps: workflowSteps.slice(1) } }

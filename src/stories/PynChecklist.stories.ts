import type { Meta, StoryObj } from '@storybook/vue3'
import PynChecklist from '../components/PynChecklist.vue'
import { features } from './public-page-data'

const meta: Meta<typeof PynChecklist> = {
  title: 'Public/PynChecklist',
  component: PynChecklist,
  args: { items: features },
}
export default meta
type Story = StoryObj<typeof PynChecklist>

export const Default: Story = {}
export const LongItems: Story = {
  args: {
    items: [
      'A longer item of sample text that wraps onto a second line on a narrow screen',
      'Feature two',
    ],
  },
}

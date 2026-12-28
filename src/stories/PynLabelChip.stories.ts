import type { Meta, StoryObj } from '@storybook/vue3'
import PynLabelChip from '../components/PynLabelChip.vue'
import { issueLabels } from './issue-data'

const meta: Meta<typeof PynLabelChip> = {
  title: 'Issues/PynLabelChip',
  component: PynLabelChip,
  args: { name: 'bug', color: '#d73a4a', description: 'Something does not work' },
}
export default meta
type Story = StoryObj<typeof PynLabelChip>

export const Default: Story = {}
export const Linked: Story = { args: { href: '#bug' } }
export const Neutral: Story = { args: { color: undefined } }
export const Colours: Story = {
  render: () => ({
    components: { PynLabelChip },
    setup: () => ({
      labels: [...issueLabels, { id: 5, name: 'mid grey', color: '#777777' }],
    }),
    template: `<p><PynLabelChip v-for="l in labels" :key="l.id" v-bind="l" /></p>`,
  }),
}

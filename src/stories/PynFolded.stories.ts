import type { Meta, StoryObj } from '@storybook/vue3'
import PynFolded from '../components/PynFolded.vue'

const meta: Meta<typeof PynFolded> = {
  title: 'Account/PynFolded',
  component: PynFolded,
  args: { count: 2 },
  render: (args) => ({
    components: { PynFolded },
    setup: () => ({ args }),
    template: '<PynFolded v-bind="args"><p style="padding: 1rem">Folded content</p></PynFolded>',
  }),
}
export default meta
type Story = StoryObj<typeof PynFolded>

export const Default: Story = {}
export const CustomLabel: Story = { args: { label: 'Older entries' } }
export const Empty: Story = { args: { count: 0 } }

import type { Meta, StoryObj } from '@storybook/vue3'
import PynTeamChip from '../components/PynTeamChip.vue'

const meta: Meta<typeof PynTeamChip> = {
  title: 'Issues/PynTeamChip',
  component: PynTeamChip,
  parameters: { layout: 'padded' },
  args: { name: 'Art' },
}
export default meta
type Story = StoryObj<typeof PynTeamChip>

export const Default: Story = {}
export const Linked: Story = { args: { href: '#art' } }
export const LongName: Story = {
  args: { name: 'Environment art, lighting and level streaming for the northern keep' },
}

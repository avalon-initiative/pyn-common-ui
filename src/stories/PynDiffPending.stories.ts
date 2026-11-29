import type { Meta, StoryObj } from '@storybook/vue3'
import PynDiffPending from '../components/PynDiffPending.vue'

const meta: Meta<typeof PynDiffPending> = {
  title: 'Diff/PynDiffPending',
  component: PynDiffPending,
  parameters: { layout: 'padded' },
  args: { comment: { path: 'Cargo.lock', side: 'right', line: 24, body: 'Check this checksum.' } },
}
export default meta
type Story = StoryObj<typeof PynDiffPending>

export const OnItsLine: Story = {}
export const NotInTheDiff: Story = { args: { showLine: true } }

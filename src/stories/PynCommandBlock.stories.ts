import type { Meta, StoryObj } from '@storybook/vue3'
import PynCommandBlock from '../components/PynCommandBlock.vue'
import { terminalLines } from './public-cards-data'

const meta: Meta<typeof PynCommandBlock> = {
  title: 'Browse/PynCommandBlock',
  component: PynCommandBlock,
  args: {
    label: 'commands',
    lines: [
      '# Get a work tree and publish a first commit',
      'pyn clone acme/game',
      'cd game',
      'pyn add .',
      'pyn commit -m "First commit"',
      'pyn push',
    ],
  },
}
export default meta
type Story = StoryObj<typeof PynCommandBlock>

export const Default: Story = {}
export const SingleCommand: Story = { args: { lines: ['pyn clone acme/game'] } }
/** Terminal output: typed commands after `$`, then plain, error and success lines. Only commands are copied. */
export const TerminalOutput: Story = { args: { label: 'terminal', lines: terminalLines } }

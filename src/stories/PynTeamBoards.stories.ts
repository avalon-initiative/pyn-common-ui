import type { Meta, StoryObj } from '@storybook/vue3'
import PynTeamBoards from '../components/PynTeamBoards.vue'
import { boards } from './board-data'

const teamBoards = boards.map((b, i) => ({
  ...b,
  runningSprint: i === 0 ? { number: 2, title: 'Sprint two' } : null,
}))

const meta: Meta<typeof PynTeamBoards> = {
  title: 'Boards/PynTeamBoards',
  component: PynTeamBoards,
  parameters: { layout: 'padded' },
  args: { boards: teamBoards },
}
export default meta
type Story = StoryObj<typeof PynTeamBoards>

export const Listed: Story = {}
export const Empty: Story = { args: { boards: [] } }
export const Loading: Story = { args: { loading: true } }
export const Failed: Story = { args: { error: 'Could not load boards.' } }

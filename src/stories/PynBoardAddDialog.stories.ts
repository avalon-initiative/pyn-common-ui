import type { Meta, StoryObj } from '@storybook/vue3'
import PynBoardAddDialog from '../components/PynBoardAddDialog.vue'
import { board, sprints } from './board-data'

const meta: Meta<typeof PynBoardAddDialog> = {
  title: 'Boards/PynBoardAddDialog',
  component: PynBoardAddDialog,
  args: { open: true, org: 'acme', statuses: board.statuses, status: 1 },
}
export default meta
type Story = StoryObj<typeof PynBoardAddDialog>

export const Open: Story = {}
export const Refused: Story = { args: { error: 'You may not add issues of this repository.' } }
export const WithSprints: Story = { args: { sprints, sprint: 2 } }

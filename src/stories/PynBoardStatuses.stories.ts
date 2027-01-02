import type { Meta, StoryObj } from '@storybook/vue3'
import PynBoardStatuses from '../components/PynBoardStatuses.vue'
import { board } from './board-data'

const meta: Meta<typeof PynBoardStatuses> = {
  title: 'Boards/PynBoardStatuses',
  component: PynBoardStatuses,
  args: { open: true, statuses: board.statuses },
}
export default meta
type Story = StoryObj<typeof PynBoardStatuses>

export const Statuses: Story = {}
export const None: Story = { args: { statuses: [] } }
export const Refused: Story = { args: { addError: 'A status has that name already.' } }

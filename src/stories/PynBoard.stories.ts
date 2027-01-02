import type { Meta, StoryObj } from '@storybook/vue3'
import PynBoard from '../components/PynBoard.vue'
import { board, boardSettings, columns } from './board-data'

const meta: Meta<typeof PynBoard> = {
  title: 'Boards/PynBoard',
  component: PynBoard,
  parameters: { layout: 'padded' },
  args: { board, columns, org: 'acme' },
}
export default meta
type Story = StoryObj<typeof PynBoard>

export const Reader: Story = {}
export const Manager: Story = { args: { canManage: true } }
export const Owner: Story = {
  args: { canManage: true, canManageSettings: true, settings: boardSettings },
}
export const Editing: Story = { args: { canManage: true, editing: true } }
export const ManagingStatuses: Story = { args: { canManage: true, managing: true } }
export const NewBoard: Story = {
  args: { canManage: true, board: { ...board, statuses: [] }, columns: [] },
}
export const MoveRefused: Story = {
  args: { moveError: 'You may not move issues of this repository.' },
}
export const Loading: Story = { args: { loading: true } }

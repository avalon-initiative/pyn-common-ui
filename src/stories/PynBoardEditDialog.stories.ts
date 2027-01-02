import type { Meta, StoryObj } from '@storybook/vue3'
import PynBoardEditDialog from '../components/PynBoardEditDialog.vue'
import { board } from './board-data'

const meta: Meta<typeof PynBoardEditDialog> = {
  title: 'Boards/PynBoardEditDialog',
  component: PynBoardEditDialog,
  args: { open: true, board },
}
export default meta
type Story = StoryObj<typeof PynBoardEditDialog>

export const Edit: Story = {}
export const Refused: Story = { args: { error: 'You may not change this board.' } }

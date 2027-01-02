import type { Meta, StoryObj } from '@storybook/vue3'
import PynSprintEndDialog from '../components/PynSprintEndDialog.vue'
import { sprints } from './board-data'

const meta: Meta<typeof PynSprintEndDialog> = {
  title: 'Boards/PynSprintEndDialog',
  component: PynSprintEndDialog,
  args: { open: true, kind: 'complete', sprint: sprints[1], sprints },
}
export default meta
type Story = StoryObj<typeof PynSprintEndDialog>

export const Complete: Story = {}
export const Delete: Story = { args: { kind: 'delete' } }
export const DeleteCompleted: Story = { args: { kind: 'delete', sprint: sprints[0] } }
export const Refused: Story = { args: { error: 'That sprint is already completed.' } }

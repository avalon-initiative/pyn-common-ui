import type { Meta, StoryObj } from '@storybook/vue3'
import PynSprintEndDialog from '../components/PynSprintEndDialog.vue'
import { sprintNow, sprints } from './board-data'

const meta: Meta<typeof PynSprintEndDialog> = {
  title: 'Boards/PynSprintEndDialog',
  component: PynSprintEndDialog,
  args: { open: true, kind: 'complete', sprint: sprints[1], sprints },
}
export default meta
type Story = StoryObj<typeof PynSprintEndDialog>

export const Complete: Story = {}
export const OpenInFinishedColumn: Story = {
  args: {
    warning: {
      sprint: sprints[1]!.number,
      counts: [
        { status: 'Done', count: 2 },
        { status: 'Released', count: 1 },
      ],
    },
  },
}
export const IntoNewSprint: Story = {
  args: { allowNew: true, now: sprintNow },
  play: async ({ canvasElement }) => {
    const select = canvasElement.ownerDocument.querySelector('select')!
    select.value = 'new'
    select.dispatchEvent(new Event('change'))
  },
}
export const Delete: Story = { args: { kind: 'delete' } }
export const DeleteCompleted: Story = { args: { kind: 'delete', sprint: sprints[0] } }
export const Refused: Story = { args: { error: 'That sprint is already completed.' } }

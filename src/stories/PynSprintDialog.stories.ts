import type { Meta, StoryObj } from '@storybook/vue3'
import PynSprintDialog from '../components/PynSprintDialog.vue'
import { sprintNow, sprints } from './board-data'

const meta: Meta<typeof PynSprintDialog> = {
  title: 'Boards/PynSprintDialog',
  component: PynSprintDialog,
  args: { open: true, sprints, now: sprintNow },
}
export default meta
type Story = StoryObj<typeof PynSprintDialog>

export const Create: Story = {}
export const Edit: Story = { args: { sprint: sprints[2] } }
export const Refused: Story = { args: { error: 'These dates overlap Sprint 2.' } }

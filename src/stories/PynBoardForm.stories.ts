import type { Meta, StoryObj } from '@storybook/vue3'
import PynBoardForm from '../components/PynBoardForm.vue'
import { issueTeams } from './issue-data'

const meta: Meta<typeof PynBoardForm> = {
  title: 'Boards/PynBoardForm',
  component: PynBoardForm,
  parameters: { layout: 'padded' },
  args: { teams: issueTeams },
}
export default meta
type Story = StoryObj<typeof PynBoardForm>

export const New: Story = {}
export const Refused: Story = { args: { error: 'You may not create a board here.' } }

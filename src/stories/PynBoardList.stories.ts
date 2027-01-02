import type { Meta, StoryObj } from '@storybook/vue3'
import PynBoardList from '../components/PynBoardList.vue'
import { boards } from './board-data'
import { issueTeams } from './issue-data'

const meta: Meta<typeof PynBoardList> = {
  title: 'Boards/PynBoardList',
  component: PynBoardList,
  parameters: { layout: 'padded' },
  args: { boards },
}
export default meta
type Story = StoryObj<typeof PynBoardList>

export const Reader: Story = {}
export const Creating: Story = { args: { canCreate: true, creating: true, teams: issueTeams } }
export const Empty: Story = { args: { boards: [], canCreate: true } }
export const EmptyForAReader: Story = { args: { boards: [] } }
export const Loading: Story = { args: { loading: true } }
export const Failed: Story = { args: { error: 'Could not load boards.' } }

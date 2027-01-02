import type { Meta, StoryObj } from '@storybook/vue3'
import PynBoard from '../components/PynBoard.vue'
import { board, boardSettings, columns, sprintColumns, sprintNow, sprints } from './board-data'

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
export const BoardPage: Story = {
  args: { hideHeader: true, reorderable: true, openable: true },
}
export const WithoutNoStatus: Story = { args: { hideNoStatus: true } }
export const Loading: Story = { args: { loading: true } }

const withSprints = { columns: sprintColumns, sprints, now: sprintNow, canManage: true }
export const AllIssuesWithSprints: Story = { args: withSprints }
export const CurrentSprint: Story = { args: { ...withSprints, sprint: 'current' } }
export const CurrentSprintReader: Story = {
  args: { ...withSprints, canManage: false, sprint: 'current' },
}
export const PlannedSprint: Story = {
  args: { ...withSprints, columns: [], sprint: 3 },
}
export const CompletedSprint: Story = {
  args: {
    ...withSprints,
    sprint: 1,
    columns: sprintColumns.map((c) => ({
      ...c,
      items: c.items.map((i) => ({ ...i, sprint: null, carriedOver: true })),
    })),
  },
}
export const NoSprintYet: Story = { args: { sprints: [], canManage: true } }
export const NoSprintYetReader: Story = { args: { sprints: [] } }
export const NoSprintRunning: Story = {
  args: {
    ...withSprints,
    sprint: 'current',
    sprints: sprints.filter((s) => s.state !== 'running'),
  },
}
export const SprintsLoading: Story = { args: { sprints: [], sprintsLoading: true } }
export const SprintsFailed: Story = {
  args: { sprints: [], sprintsError: 'The sprints could not be loaded.' },
}
export const ReadOnly: Story = {
  args: { ...CompletedSprint.args, readonly: true, openable: true },
}

import type { Meta, StoryObj } from '@storybook/vue3'
import PynBoardRoadmap from '../components/PynBoardRoadmap.vue'
import { roadmapSprints, tableFields, tableRows } from './board-table-data'

const meta: Meta<typeof PynBoardRoadmap> = {
  title: 'Boards/PynBoardRoadmap',
  component: PynBoardRoadmap,
  parameters: { layout: 'padded' },
  args: { rows: tableRows, sprints: roadmapSprints, fields: tableFields, today: '2027-01-08' },
}
export default meta
type Story = StoryObj<typeof PynBoardRoadmap>

export const Scheduled: Story = {}
export const Grouped: Story = {
  args: { view: { order: [], hidden: [], sort: null, group: 'status' } },
}
export const ManySprints: Story = {
  args: {
    sprints: Array.from({ length: 12 }, (_, i) => ({
      number: i + 1,
      title: `Sprint ${i + 1}`,
      startsOn: new Date(Date.UTC(2027, 0, 2 + i * 14)).toISOString().slice(0, 10),
      endsOn: new Date(Date.UTC(2027, 0, 15 + i * 14)).toISOString().slice(0, 10),
    })),
  },
}
export const NoDatedSprints: Story = { args: { sprints: [] } }
export const Empty: Story = { args: { rows: [] } }
export const Loading: Story = { args: { loading: true } }
export const Failed: Story = { args: { error: 'The items could not be loaded.' } }
export const MorePages: Story = { args: { hasMore: true } }

import type { Meta, StoryObj } from '@storybook/vue3'
import PynBoardTable from '../components/PynBoardTable.vue'
import { tableFields, tableRows } from './board-table-data'

const meta: Meta<typeof PynBoardTable> = {
  title: 'Boards/PynBoardTable',
  component: PynBoardTable,
  parameters: { layout: 'padded' },
  args: { fields: tableFields, rows: tableRows, canAdd: true },
}
export default meta
type Story = StoryObj<typeof PynBoardTable>

export const Editable: Story = {}
export const Reader: Story = {
  args: { canAdd: false, rows: tableRows.map((r) => ({ ...r, canEdit: false })) },
}
export const GroupedAndSorted: Story = {
  args: {
    view: {
      order: [],
      hidden: ['notes'],
      sort: { key: 'estimate', direction: 'asc' },
      group: 'status',
    },
  },
}
export const PendingAndRefused: Story = {
  args: {
    rows: tableRows.map((r, i) =>
      i === 0
        ? { ...r, pending: ['title', 'status'] }
        : i === 1
          ? {
              ...r,
              errors: {
                title: 'The title could not be saved.',
                labels: 'You may not label this issue.',
              },
            }
          : r,
    ),
    adding: false,
    addError: 'Name the repository as repository#12.',
    draft: 'Webhook retries',
  },
}
export const SidePanel: Story = { args: { openId: tableRows[0]!.id } }
export const Empty: Story = { args: { rows: [] } }
export const Loading: Story = { args: { loading: true } }
export const Failed: Story = { args: { error: 'The items could not be loaded.' } }
export const MorePages: Story = { args: { hasMore: true } }
export const CountsAcrossPages: Story = {
  args: {
    view: { order: [], hidden: ['notes'], sort: null, group: 'status' },
    groupCounts: { todo: 31, progress: 4, done: 118, '': 7 },
    hasMore: true,
  },
}

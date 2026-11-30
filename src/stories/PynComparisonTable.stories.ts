import type { Meta, StoryObj } from '@storybook/vue3'
import PynComparisonTable from '../components/PynComparisonTable.vue'
import { columns, groups } from './public-page-data'

const meta: Meta<typeof PynComparisonTable> = {
  title: 'Public/PynComparisonTable',
  component: PynComparisonTable,
  args: {
    caption: 'Compare plans',
    columns,
    groups,
    note: 'A note about the values in the table.',
  },
}
export default meta
type Story = StoryObj<typeof PynComparisonTable>

export const Default: Story = {}
export const VisibleCaption: Story = { args: { showCaption: true } }
export const NoFeaturedColumn: Story = {
  args: { columns: columns.map((c) => ({ ...c, featured: false })), note: undefined },
}

/** A narrow viewport: the table scrolls sideways in a focusable region and the row labels stay put. */
export const NarrowScroll: Story = {
  decorators: [() => ({ template: '<div style="max-width:22.5rem"><story /></div>' })],
}

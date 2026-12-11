import type { Meta, StoryObj } from '@storybook/vue3'
import PynDataTable from '../components/PynDataTable.vue'

interface Row {
  path: string
  owner: string
}

const args = {
  label: 'Files',
  columns: [
    { key: 'path', label: 'Path', primary: true },
    { key: 'owner', label: 'Owner', shrink: true },
  ],
  rows: [
    { path: 'Content/Maps/Main.umap', owner: 'alice' },
    { path: `${'deeply/'.repeat(12)}Hero.uasset`, owner: 'bob' },
  ] as Row[],
  rowKey: (r: unknown) => (r as Row).path,
}

// The component is generic, which `component` cannot take, so the story renders it itself.
const meta: Meta = {
  title: 'Foundation/PynDataTable',
  args,
  render: (a) => ({
    components: { PynDataTable },
    setup: () => ({ a }),
    template: `<PynDataTable v-bind="a">
      <template #cell-path="{ row }">{{ row.path }}</template>
      <template #cell-owner="{ row }">{{ row.owner }}</template>
    </PynDataTable>`,
  }),
}
export default meta
type Story = StoryObj

export const Default: Story = {}
export const Stacked: Story = { parameters: { viewport: { defaultViewport: 'mobile1' } } }

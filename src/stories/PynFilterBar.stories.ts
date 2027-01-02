import type { Meta, StoryObj } from '@storybook/vue3'
import { ref } from 'vue'
import PynFilterBar from '../components/PynFilterBar.vue'
import { filterKeys, filterValues } from './filter-bar-data'

const meta: Meta<typeof PynFilterBar> = {
  title: 'Boards/PynFilterBar',
  component: PynFilterBar,
  parameters: { layout: 'padded' },
  args: { modelValue: '', keys: filterKeys, values: filterValues, count: 12 },
  render: (args) => ({
    components: { PynFilterBar },
    setup() {
      const query = ref(args.modelValue)
      return { args, query }
    },
    template: '<div style="min-height: 24rem"><PynFilterBar v-bind="args" v-model="query" /></div>',
  }),
}
export default meta
type Story = StoryObj<typeof PynFilterBar>

export const Empty: Story = {}
export const Filtered: Story = {
  args: { modelValue: 'status:"In Progress",Done -label:bug sprint:@current 14', count: 3 },
}
export const WithoutACount: Story = { args: { count: undefined } }

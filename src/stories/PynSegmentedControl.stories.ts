import type { Meta, StoryObj } from '@storybook/vue3'
import { ref } from 'vue'
import PynSegmentedControl from '../components/PynSegmentedControl.vue'
import { periods } from './public-page-data'

const meta: Meta<typeof PynSegmentedControl> = {
  title: 'Public/PynSegmentedControl',
  component: PynSegmentedControl,
  args: { legend: 'Billing period', options: periods, modelValue: 'month' },
  render: (args) => ({
    components: { PynSegmentedControl },
    setup: () => ({ args, value: ref(args.modelValue) }),
    template: `
      <PynSegmentedControl v-bind="args" v-model="value" />
      <p>Selected: {{ value }}</p>`,
  }),
}
export default meta
type Story = StoryObj<typeof PynSegmentedControl>

export const FirstSelected: Story = {}
export const SecondSelected: Story = { args: { modelValue: 'year' } }
export const VisibleLegend: Story = { args: { showLegend: true } }
export const ThreeOptions: Story = {
  args: {
    legend: 'View',
    options: [
      { value: 'a', label: 'Option A' },
      { value: 'b', label: 'Option B' },
      { value: 'c', label: 'Option C' },
    ],
    modelValue: 'b',
  },
}

import type { Meta, StoryObj } from '@storybook/vue3'
import PynPlanCard from '../components/PynPlanCard.vue'
import PynPlanGrid from '../components/PynPlanGrid.vue'

const meta: Meta<typeof PynPlanGrid> = {
  title: 'Public/PynPlanGrid',
  component: PynPlanGrid,
  render: (args) => ({
    components: { PynPlanCard, PynPlanGrid },
    setup: () => ({ args, state: args.busy ? 'loading' : 'ready' }),
    template: `
      <PynPlanGrid v-bind="args">
        <PynPlanCard v-for="n in ['A', 'B', 'C']" :key="n" :name="'Plan ' + n" :state="state"
          :price="{ amount: '$X' }" :features="['Feature one', 'Feature two']" />
      </PynPlanGrid>`,
  }),
}
export default meta
type Story = StoryObj<typeof PynPlanGrid>

export const Default: Story = {}
export const Busy: Story = { args: { busy: true } }

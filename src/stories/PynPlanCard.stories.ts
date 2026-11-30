import type { Meta, StoryObj } from '@storybook/vue3'
import { computed, ref } from 'vue'
import PynPlanCard from '../components/PynPlanCard.vue'
import PynPlanGrid from '../components/PynPlanGrid.vue'
import PynSegmentedControl from '../components/PynSegmentedControl.vue'
import type { PlanCardState } from '../types/public-page.types'
import { features, periods } from './public-page-data'

const meta: Meta<typeof PynPlanCard> = {
  title: 'Public/PynPlanCard',
  component: PynPlanCard,
  args: {
    name: 'Plan A',
    audience: 'A line about who the plan is for.',
    price: { amount: '$X', unit: 'per month', note: 'Billed monthly' },
    action: { label: 'Choose Plan A', href: '#' },
    features,
  },
}
export default meta
type Story = StoryObj<typeof PynPlanCard>

const narrow = [
  () => ({ template: '<div style="max-width:22rem;padding-top:1rem"><story /></div>' }),
]

export const Default: Story = {
  decorators: narrow,
}
export const Featured: Story = {
  decorators: narrow,
  args: {
    featured: true,
    tag: { label: 'Tag text' },
    action: { label: 'Choose Plan A', href: '#', primary: true },
  },
}
export const Offer: Story = {
  decorators: narrow,
  args: {
    tag: { label: 'Offer', tone: 'offer' },
    price: { amount: '$X', regular: '$Y', unit: 'per month', note: 'Billed monthly' },
    offer: 'Offer ends on a date, then $Y a month',
  },
}
export const WithLead: Story = {
  decorators: narrow,
  args: { lead: 'Everything in Plan B, plus' },
}
export const ButtonAction: Story = {
  decorators: narrow,
  args: { action: { label: 'Choose Plan A' } },
}
export const CurrentPlan: Story = {
  decorators: narrow,
  args: { action: { label: 'Current plan', disabled: true } },
}
export const Loading: Story = {
  decorators: narrow,
  args: { state: 'loading' },
}
export const PriceUnavailable: Story = {
  decorators: narrow,
  args: { state: 'unavailable', tag: { label: 'Offer', tone: 'offer' }, offer: 'Hidden' },
}

/** Three cards in the grid with the billing period control and every catalogue state. */
export const Grid: StoryObj<{ state: PlanCardState }> = {
  args: { state: 'ready' },
  argTypes: { state: { control: 'inline-radio', options: ['ready', 'loading', 'unavailable'] } },
  render: (args) => ({
    components: { PynPlanCard, PynPlanGrid, PynSegmentedControl },
    setup() {
      const period = ref('month')
      const amount = computed(() => (period.value === 'month' ? '$X' : '$Y'))
      return { args, period, periods, amount, features }
    },
    template: `
      <PynSegmentedControl v-model="period" legend="Billing period" :options="periods" />
      <PynPlanGrid :busy="args.state === 'loading'" style="margin-top:var(--pyn-space-6)">
        <PynPlanCard name="Plan A" audience="A line about who the plan is for." :state="args.state"
          :price="{ amount: '$0', unit: 'forever' }" :action="{ label: 'Choose Plan A', href: '#' }" :features="features" />
        <PynPlanCard name="Plan B" audience="A longer line about who the plan is for, which wraps." :state="args.state"
          :tag="{ label: 'Offer', tone: 'offer' }" :price="{ amount, regular: '$Z', unit: 'per month' }"
          offer="Offer ends on a date" :action="{ label: 'Choose Plan B', href: '#' }"
          lead="Everything in Plan A, plus" :features="features.slice(0, 3)" />
        <PynPlanCard name="Plan C" audience="A line about who the plan is for." :state="args.state" featured
          :tag="{ label: 'Tag text' }" :price="{ amount, unit: 'per user / month', note: 'Billed per period' }"
          :action="{ label: 'Choose Plan C', href: '#', primary: true }"
          lead="Everything in Plan B, plus" :features="features" />
      </PynPlanGrid>`,
  }),
}
export const GridLoading: StoryObj<{ state: PlanCardState }> = {
  ...Grid,
  args: { state: 'loading' },
}
export const GridPriceUnavailable: StoryObj<{ state: PlanCardState }> = {
  ...Grid,
  args: { state: 'unavailable' },
}

import type { Meta, StoryObj } from '@storybook/vue3'
import PynCardGrid from '../components/PynCardGrid.vue'
import { cards } from './public-page-data'

const card = `<article style="padding:var(--pyn-space-6);border:1px solid var(--pyn-border);border-radius:var(--pyn-radius-lg)"><h3 style="margin:0 0 var(--pyn-space-2)">{{ c.title }}</h3><p style="margin:0;color:var(--pyn-text-muted)">{{ c.body }}</p></article>`

const meta: Meta<typeof PynCardGrid> = {
  title: 'Public/PynCardGrid',
  component: PynCardGrid,
  args: { columns: 3 },
  render: (args) => ({
    components: { PynCardGrid },
    setup: () => ({ args, cards }),
    template: `<PynCardGrid v-bind="args"><div v-for="c in cards" :key="c.title">${card}</div></PynCardGrid>`,
  }),
}
export default meta
type Story = StoryObj<typeof PynCardGrid>

export const ThreeColumns: Story = {}
export const TwoColumns: Story = {
  args: { columns: 2 },
  render: (args) => ({
    components: { PynCardGrid },
    setup: () => ({ args, cards: cards.slice(0, 4) }),
    template: `<PynCardGrid v-bind="args"><div v-for="c in cards" :key="c.title">${card}</div></PynCardGrid>`,
  }),
}
export const AsList: Story = {
  args: { as: 'ul' },
  render: (args) => ({
    components: { PynCardGrid },
    setup: () => ({ args, cards }),
    template: `<PynCardGrid v-bind="args"><li v-for="c in cards" :key="c.title">${card}</li></PynCardGrid>`,
  }),
}
export const ActionAfterList: Story = {
  render: (args) => ({
    components: { PynCardGrid },
    setup: () => ({ args }),
    template: `<PynCardGrid v-bind="args"><article style="padding:var(--pyn-space-6);border:1px solid var(--pyn-border);border-radius:var(--pyn-radius-lg)"><h3>Plan</h3><ul><li>One</li><li>Two</li></ul><a href="#" style="display:inline-block">Get started</a></article></PynCardGrid>`,
  }),
}

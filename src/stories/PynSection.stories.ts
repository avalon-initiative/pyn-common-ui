import type { Meta, StoryObj } from '@storybook/vue3'
import PynCardGrid from '../components/PynCardGrid.vue'
import PynModeText from '../components/PynModeText.vue'
import PynSection from '../components/PynSection.vue'
import PynViewAction from '../components/PynViewAction.vue'
import { cards } from './public-page-data'

const card = `<article style="padding:var(--pyn-space-6);border:1px solid var(--pyn-border);border-radius:var(--pyn-radius-lg);background:var(--pyn-bg)"><h3 style="margin:0 0 var(--pyn-space-2)">{{ c.title }}</h3><p style="margin:0;color:var(--pyn-text-muted)">{{ c.body }}</p></article>`

const meta: Meta<typeof PynSection> = {
  title: 'Public/PynSection',
  component: PynSection,
  parameters: { layout: 'fullscreen' },
  args: {
    eyebrow: 'Eyebrow text',
    heading: 'A section heading',
    lede: 'A lede paragraph of sample text that explains the section.',
  },
  render: (args) => ({
    components: { PynSection, PynCardGrid, PynViewAction },
    setup: () => ({ args, cards: cards.slice(0, 3) }),
    template: `
      <PynSection v-bind="args">
        <PynCardGrid><div v-for="c in cards" :key="c.title">${card}</div></PynCardGrid>
        <template #actions><PynViewAction href="#">Action</PynViewAction></template>
      </PynSection>`,
  }),
}
export default meta
type Story = StoryObj<typeof PynSection>

export const Default: Story = {}
export const Centered: Story = { args: { center: true } }
export const Subtle: Story = { args: { subtle: true } }
export const ModeHeading: Story = {
  render: (args) => ({
    components: { PynSection, PynModeText },
    setup: () => ({ args }),
    template: `
      <PynSection v-bind="args" subtle>
        <template #heading><PynModeText mode="shared">Merge</PynModeText> and <PynModeText mode="exclusive">Lock</PynModeText></template>
      </PynSection>`,
  }),
}

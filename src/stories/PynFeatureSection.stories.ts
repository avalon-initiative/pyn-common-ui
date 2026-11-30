import type { Meta, StoryObj } from '@storybook/vue3'
import PynChecklist from '../components/PynChecklist.vue'
import PynFeatureSection from '../components/PynFeatureSection.vue'
import PynViewAction from '../components/PynViewAction.vue'
import { features } from './public-page-data'

const media = `<div style="min-height:12rem;border:1px dashed var(--pyn-border);border-radius:var(--pyn-radius-lg)" role="img" aria-label="Sample media"></div>`

const meta: Meta<typeof PynFeatureSection> = {
  title: 'Public/PynFeatureSection',
  component: PynFeatureSection,
  parameters: { layout: 'fullscreen' },
  args: {
    eyebrow: 'Eyebrow text',
    heading: 'A section heading',
    lede: 'A lede paragraph of sample text that explains the section.',
  },
  render: (args) => ({
    components: { PynFeatureSection, PynChecklist, PynViewAction },
    setup: () => ({ args, features }),
    template: `
      <PynFeatureSection v-bind="args">
        <PynChecklist :items="features" />
        <template #actions><PynViewAction href="#">Action</PynViewAction></template>
        <template #media>${media}</template>
      </PynFeatureSection>`,
  }),
}
export default meta
type Story = StoryObj<typeof PynFeatureSection>

export const WithMedia: Story = {}
export const Flipped: Story = { args: { flip: true } }
export const TextOnly: Story = {
  render: (args) => ({
    components: { PynFeatureSection, PynChecklist },
    setup: () => ({ args, features }),
    template:
      '<PynFeatureSection v-bind="args"><PynChecklist :items="features" /></PynFeatureSection>',
  }),
}

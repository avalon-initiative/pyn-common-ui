import type { Meta, StoryObj } from '@storybook/vue3'
import PynHero from '../components/PynHero.vue'
import PynModeText from '../components/PynModeText.vue'
import PynViewAction from '../components/PynViewAction.vue'

const media = `<div style="min-height:12rem;border:1px dashed var(--pyn-border);border-radius:var(--pyn-radius-lg)" role="img" aria-label="Sample media"></div>`

const meta: Meta<typeof PynHero> = {
  title: 'Public/PynHero',
  component: PynHero,
  parameters: { layout: 'fullscreen' },
  args: {
    eyebrow: 'Eyebrow text',
    heading: 'A large headline for the page',
    lede: 'A lede paragraph of sample text that introduces the page in a sentence or two.',
  },
  render: (args) => ({
    components: { PynHero, PynViewAction },
    setup: () => ({ args }),
    template: `
      <PynHero v-bind="args">
        <template #actions>
          <PynViewAction href="#" primary>Primary action</PynViewAction>
          <PynViewAction href="#">Secondary action</PynViewAction>
        </template>
        <template #media>${media}</template>
      </PynHero>`,
  }),
}
export default meta
type Story = StoryObj<typeof PynHero>

export const Stacked: Story = {}
export const Split: Story = { args: { split: true } }
export const SplitFlipped: Story = { args: { split: true, flip: true } }
export const TextOnly: Story = {
  render: (args) => ({
    components: { PynHero },
    setup: () => ({ args }),
    template: '<PynHero v-bind="args" />',
  }),
}
/** Words coloured by collaboration mode through `PynModeText` in the `heading` slot. */
export const ModeHeading: Story = {
  render: (args) => ({
    components: { PynHero, PynModeText },
    setup: () => ({ args }),
    template: `
      <PynHero v-bind="args">
        <template #heading><PynModeText mode="shared">Merge</PynModeText> what can be merged. <PynModeText mode="exclusive">Lock</PynModeText> what shouldn't be.</template>
      </PynHero>`,
  }),
}

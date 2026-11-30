import type { Meta, StoryObj } from '@storybook/vue3'
import PynButton from '../components/PynButton.vue'
import PynCallToAction from '../components/PynCallToAction.vue'
import PynModeText from '../components/PynModeText.vue'

const meta: Meta<typeof PynCallToAction> = {
  title: 'Public/PynCallToAction',
  component: PynCallToAction,
  parameters: { layout: 'fullscreen' },
  args: {
    heading: 'Keep your code and your art in one repository',
    lede: 'pyn is open source under the Apache 2.0 licence. Run your own server and start with pyn lock.',
  },
  render: (args) => ({
    components: { PynButton, PynCallToAction },
    setup: () => ({ args }),
    template: `
      <PynCallToAction v-bind="args">
        <template #actions>
          <PynButton href="#getting-started" size="lg" label="Get started" />
          <PynButton href="#source" size="lg" variant="secondary" label="View the source" />
        </template>
      </PynCallToAction>`,
  }),
}
export default meta
type Story = StoryObj<typeof PynCallToAction>

export const Default: Story = {}
export const MottoHeading: Story = {
  render: (args) => ({
    components: { PynButton, PynCallToAction, PynModeText },
    setup: () => ({ args }),
    template: `
      <PynCallToAction :lede="args.lede">
        <template #heading><PynModeText mode="shared">Merge</PynModeText> what can be merged, <PynModeText mode="exclusive">lock</PynModeText> what shouldn't be.</template>
        <template #actions><PynButton href="#getting-started" size="lg" label="Get started" /></template>
      </PynCallToAction>`,
  }),
}

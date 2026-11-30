import type { Meta, StoryObj } from '@storybook/vue3'
import PynInstallBlock from '../components/PynInstallBlock.vue'
import PynViewAction from '../components/PynViewAction.vue'
import { installLines, installPoints } from './platform-data'

const meta: Meta<typeof PynInstallBlock> = {
  title: 'Public/PynInstallBlock',
  component: PynInstallBlock,
  parameters: { layout: 'fullscreen' },
  args: {
    eyebrow: 'Your server',
    heading: 'Self-host in minutes',
    lede: 'One script installs the server and the web app on your own machine and sets up the pyn command.',
    lines: installLines,
    points: installPoints,
  },
  render: (args) => ({
    components: { PynInstallBlock, PynViewAction },
    setup: () => ({ args }),
    template: `
      <PynInstallBlock v-bind="args">
        <template #actions><PynViewAction href="#getting-started">Read the install guide</PynViewAction></template>
      </PynInstallBlock>`,
  }),
}
export default meta
type Story = StoryObj<typeof PynInstallBlock>

export const Default: Story = {}
export const CommandOnly: Story = {
  args: { points: [], lede: undefined },
  render: (args) => ({
    components: { PynInstallBlock },
    setup: () => ({ args }),
    template: `<PynInstallBlock v-bind="args" />`,
  }),
}

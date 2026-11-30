import type { Meta, StoryObj } from '@storybook/vue3'
import PynTooltip from '../components/PynTooltip.vue'

const meta: Meta<typeof PynTooltip> = { title: 'Primitives/PynTooltip', component: PynTooltip }
export default meta
type Story = StoryObj<typeof PynTooltip>

/** Hover or focus the button; Escape hides the tip. */
export const Default: Story = {
  args: { text: 'Exclusive: one editor at a time' },
  render: (args) => ({
    components: { PynTooltip },
    setup: () => ({ args }),
    template:
      '<div style="padding: 3rem"><PynTooltip v-bind="args"><button type="button" :aria-label="args.text">?</button></PynTooltip></div>',
  }),
}

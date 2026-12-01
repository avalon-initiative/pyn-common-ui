import type { Meta, StoryObj } from '@storybook/vue3'
import PynCard from '../components/PynCard.vue'
import PynCardGrid from '../components/PynCardGrid.vue'

const meta: Meta<typeof PynCard> = {
  title: 'Public/PynCard',
  component: PynCard,
  args: { heading: 'Self-host', headingLevel: 3 },
  render: (args) => ({
    components: { PynCard },
    setup: () => ({ args }),
    template: `<PynCard v-bind="args"><p>Run the server on your own machine with Docker and point the CLI at it.</p></PynCard>`,
  }),
}
export default meta
type Story = StoryObj<typeof PynCard>

export const Default: Story = {}
export const SharedAccent: Story = {
  args: { accent: 'shared', heading: 'Merge what can be merged' },
}
export const ExclusiveAccent: Story = {
  args: { accent: 'exclusive', heading: "Lock what shouldn't be" },
}
/** The `header` slot takes a heading with extra content such as a label. */
export const HeaderSlot: Story = {
  render: () => ({
    components: { PynCard },
    template: `<PynCard accent="exclusive">
      <template #header><h3 style="margin: 0">Hosted</h3><span>Coming later</span></template>
      <p>We run the server for you.</p>
    </PynCard>`,
  }),
}
export const InGrid: Story = {
  render: () => ({
    components: { PynCard, PynCardGrid },
    template: `<PynCardGrid as="ul" :columns="2">
      <PynCard as="li" accent="shared" heading="Shared paths"><p>Edit together and merge.</p></PynCard>
      <PynCard as="li" accent="exclusive" heading="Exclusive paths"><p>One person at a time, enforced by the server.</p></PynCard>
    </PynCardGrid>`,
  }),
}

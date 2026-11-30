import type { Meta, StoryObj } from '@storybook/vue3'
import { ref } from 'vue'
import PynBanner from '../components/PynBanner.vue'
import PynShell from '../components/PynShell.vue'
import PynTopBar from '../components/PynTopBar.vue'

const meta: Meta<typeof PynBanner> = {
  title: 'Public/PynBanner',
  component: PynBanner,
  parameters: { layout: 'fullscreen' },
  args: { label: 'Label', href: '#', linkLabel: 'Learn more' },
  render: (args) => ({
    components: { PynBanner },
    setup: () => ({ args }),
    template: '<PynBanner v-bind="args">Sample announcement text.</PynBanner>',
  }),
}
export default meta
type Story = StoryObj<typeof PynBanner>

export const Default: Story = {}
export const Dismissible: Story = { args: { dismissible: true } }
export const TextOnly: Story = { args: { label: undefined, href: undefined } }

/** The host removes the banner on `dismiss`; the page content moves up, nothing is covered. */
export const Dismissed: Story = {
  render: (args) => ({
    components: { PynBanner, PynShell, PynTopBar },
    setup: () => ({ args, shown: ref(false) }),
    template: `
      <PynShell>
        <template #top><PynTopBar signed-out theme="system" /></template>
        <template v-if="shown" #banner>
          <PynBanner v-bind="args" dismissible @dismiss="shown = false">Sample announcement text.</PynBanner>
        </template>
        <p>Banner dismissed.</p>
        <button type="button" @click="shown = true">Show the banner again</button>
      </PynShell>`,
  }),
}

/** In the shell's banner slot: in the flow under the top bar. */
export const InShell: Story = {
  render: (args) => ({
    components: { PynBanner, PynShell, PynTopBar },
    setup: () => ({ args, shown: ref(true) }),
    template: `
      <PynShell>
        <template #top><PynTopBar signed-out theme="system" /></template>
        <template v-if="shown" #banner>
          <PynBanner v-bind="args" dismissible @dismiss="shown = false">Sample announcement text.</PynBanner>
        </template>
        <p>Page content.</p>
      </PynShell>`,
  }),
}

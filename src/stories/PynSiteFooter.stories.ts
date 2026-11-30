import type { Meta, StoryObj } from '@storybook/vue3'
import PynShell from '../components/PynShell.vue'
import PynSiteFooter from '../components/PynSiteFooter.vue'
import PynTopBar from '../components/PynTopBar.vue'
import { footerColumns } from './public-page-data'

const meta: Meta<typeof PynSiteFooter> = {
  title: 'Public/PynSiteFooter',
  component: PynSiteFooter,
  parameters: { layout: 'fullscreen' },
  args: {
    brand: 'PYN',
    brandHref: '#',
    tagline: 'A short tagline for the project.',
    columns: footerColumns,
    copyright: '© Example',
  },
}
export default meta
type Story = StoryObj<typeof PynSiteFooter>

export const Default: Story = {}
export const WithVersions: Story = { args: { versions: 'Server v0.0.0 · Web v0.0.0' } }
export const LinksOnly: Story = {
  args: { brand: undefined, tagline: undefined, copyright: undefined },
}

/** A short page: the shell keeps the footer at the bottom of the window. */
export const ShortPageInShell: Story = {
  render: (args) => ({
    components: { PynShell, PynTopBar, PynSiteFooter },
    setup: () => ({ args }),
    template: `
      <PynShell>
        <template #top><PynTopBar signed-out theme="system" /></template>
        <p>One line of content.</p>
        <template #footer><PynSiteFooter v-bind="args" /></template>
      </PynShell>`,
  }),
}

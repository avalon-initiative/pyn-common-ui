import type { Meta, StoryObj } from '@storybook/vue3'
import PynShell from '../components/PynShell.vue'
import PynSlimFooter from '../components/PynSlimFooter.vue'
import PynTopBar from '../components/PynTopBar.vue'

const meta: Meta<typeof PynSlimFooter> = {
  title: 'Shell/PynSlimFooter',
  component: PynSlimFooter,
  parameters: { layout: 'fullscreen' },
  args: { docsHref: '#docs', contactHref: '#contact', supportButton: {} },
}
export default meta
type Story = StoryObj<typeof PynSlimFooter>

export const Default: Story = {}
export const WithSupportLink: Story = {
  args: { supportButton: null, supportLink: { href: 'https://example.org/support' } },
}
export const SupportHidden: Story = { args: { supportButton: null } }
export const ExtraLinks: Story = {
  args: {
    copyrightHref: '#org',
    links: [
      { label: 'Status', href: '#status' },
      { label: 'Security policy', href: '#security' },
    ],
  },
}
export const WithVersions: Story = {
  args: {
    webVersion: '0.1.2',
    serverVersion: '0.1.2',
    webRevision: '9e60ad5',
    serverRevision: 'b41c0de',
  },
}
export const VersionMismatch: Story = { args: { webVersion: '0.1.2', serverVersion: '0.2.0' } }
export const ServerUnknown: Story = { args: { webVersion: '0.1.2' } }

/** A short page: the shell keeps the bar at the bottom of the window. */
export const ShortPageInShell: Story = {
  render: (args) => ({
    components: { PynShell, PynTopBar, PynSlimFooter },
    setup: () => ({ args }),
    template: `
      <PynShell>
        <template #top><PynTopBar user="alex" theme="system" /></template>
        <p>One line of content.</p>
        <template #footer><PynSlimFooter v-bind="args" /></template>
      </PynShell>`,
  }),
}

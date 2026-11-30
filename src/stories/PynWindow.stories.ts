import type { Meta, StoryObj } from '@storybook/vue3'
import PynButton from '../components/PynButton.vue'
import PynIcon from '../components/PynIcon.vue'
import PynTree from '../components/PynTree.vue'
import PynWindow from '../components/PynWindow.vue'
import { pictureEntries, pictureNow, pictureTabs } from './product-picture-data'

const meta: Meta<typeof PynWindow> = {
  title: 'Public/PynWindow',
  component: PynWindow,
  args: { heading: 'Window title' },
  render: (args) => ({
    components: { PynWindow },
    setup: () => ({ args }),
    template: `<PynWindow v-bind="args"><p style="margin:0;padding:var(--pyn-space-4)">Any content.</p></PynWindow>`,
  }),
}
export default meta
type Story = StoryObj<typeof PynWindow>

export const Default: Story = {}
export const NoHeader: Story = { args: { heading: undefined } }
export const WithTabs: Story = { args: { tabs: pictureTabs, tabsLabel: 'Repository' } }
export const WithActions: Story = {
  render: (args) => ({
    components: { PynButton, PynWindow },
    setup: () => ({ args }),
    template: `
      <PynWindow v-bind="args">
        <template #actions><PynButton variant="secondary" label="Action" /></template>
        <p style="margin:0;padding:var(--pyn-space-4)">Any content.</p>
      </PynWindow>`,
  }),
}

/** A lone framed child such as PynTree loses its own frame and fills the window. */
export const WithTree: Story = {
  render: () => ({
    components: { PynIcon, PynTree, PynWindow },
    setup: () => ({ entries: pictureEntries, now: pictureNow, tabs: pictureTabs }),
    template: `
      <PynWindow :tabs="tabs" tabs-label="Repository">
        <template #title>
          <span><span style="color:var(--pyn-text-muted);font-weight:400">acme /</span> skyrunner</span>
          <span style="display:inline-flex;gap:var(--pyn-space-1);align-items:center;font-size:var(--pyn-text-sm);font-weight:500"><PynIcon name="branch" />main</span>
        </template>
        <PynTree :entries="entries" owner="acme" name="skyrunner" :now="now" />
      </PynWindow>`,
  }),
}

import { ref } from 'vue'
import type { Meta, StoryObj } from '@storybook/vue3'
import PynPermissionFields from '../components/PynPermissionFields.vue'
import { TOKEN_RESOURCES } from '../state/token.state'
import type { TokenLevel } from '../types/token.types'

const repository = TOKEN_RESOURCES.filter((r) => r.scope !== 'org')

const meta: Meta<typeof PynPermissionFields> = {
  title: 'Account/PynPermissionFields',
  component: PynPermissionFields,
  args: { resources: repository },
  render: (args) => ({
    components: { PynPermissionFields },
    setup: () => ({
      args,
      levels: ref<Record<string, TokenLevel | ''>>({ contents: 'write', locks: 'read' }),
    }),
    template: `<div style="max-width: 40rem; min-height: 28rem"><PynPermissionFields v-bind="args" v-model="levels" /></div>`,
  }),
}
export default meta
type Story = StoryObj<typeof PynPermissionFields>

const open = ({ canvasElement }: { canvasElement: HTMLElement }) =>
  (canvasElement.querySelector('button[aria-haspopup=listbox]') as HTMLElement | null)?.click()

/** Repository and account permissions as two tabs, each with its count. */
export const TwoTabs: Story = {}
export const ListOpen: Story = { play: open }
export const OneGroup: Story = {
  args: { resources: TOKEN_RESOURCES.filter((r) => r.scope === 'org') },
}
export const Disabled: Story = { args: { disabled: true } }

const pinned = (scheme: 'light' | 'dark'): Story => ({
  render: (args) => ({
    components: { PynPermissionFields },
    setup: () => ({
      args,
      levels: ref<Record<string, TokenLevel | ''>>({ contents: 'write', locks: 'admin' }),
    }),
    template: `<div style="color-scheme: ${scheme}; background: var(--pyn-bg); color: var(--pyn-text); padding: 1rem; max-width: 40rem; min-height: 28rem"><PynPermissionFields v-bind="args" v-model="levels" /></div>`,
  }),
  play: open,
})
export const Light: Story = pinned('light')
export const Dark: Story = pinned('dark')
export const Phone: Story = { ...pinned('light'), globals: { viewport: { value: 'mobile1' } } }

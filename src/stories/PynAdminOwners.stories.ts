import type { Meta, StoryObj } from '@storybook/vue3'
import PynAdminOwners from '../components/PynAdminOwners.vue'
import { frozenOwner, orgOwner, ownerDefaults, userOwner } from './owner-admin-data'

const meta: Meta<typeof PynAdminOwners> = {
  title: 'Admin/PynAdminOwners',
  component: PynAdminOwners,
  args: { defaults: ownerDefaults, query: 'acme' },
}
export default meta
type Story = StoryObj<typeof PynAdminOwners>

export const Empty: Story = { args: { query: '' } }
export const NotFound: Story = { args: { notFound: 'acmee', query: 'acmee' } }
/** Each limit says whether it is the owner's own or the server default; members only for an organization. */
export const Organization: Story = { args: { owner: orgOwner } }
export const User: Story = { args: { owner: userOwner, query: 'alice' } }
export const Frozen: Story = { args: { owner: frozenOwner } }
export const Busy: Story = { args: { owner: orgOwner, busy: true } }
export const Failed: Story = { args: { owner: orgOwner, error: 'Could not reach the server.' } }

const pinned = (scheme: 'light' | 'dark', owner = frozenOwner): Story => ({
  args: { owner },
  render: (args) => ({
    components: { PynAdminOwners },
    setup: () => ({ args }),
    template: `<div style="color-scheme: ${scheme}; background: var(--pyn-bg); color: var(--pyn-text); padding: 1rem"><PynAdminOwners v-bind="args" /></div>`,
  }),
})
export const Light: Story = pinned('light')
export const Dark: Story = pinned('dark')
export const Phone: Story = { ...pinned('light'), globals: { viewport: { value: 'mobile1' } } }

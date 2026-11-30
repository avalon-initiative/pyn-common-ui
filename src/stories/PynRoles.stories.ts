import type { Meta, StoryObj } from '@storybook/vue3'
import PynRoles from '../components/PynRoles.vue'

const meta: Meta<typeof PynRoles> = {
  title: 'Repository/PynRoles',
  component: PynRoles,
}
export default meta
type Story = StoryObj<typeof PynRoles>

const grants = [
  { role: 'reader', permissions: ['read'] },
  { role: 'writer', permissions: ['read', 'lock', 'checkin'] },
  {
    role: 'maintainer',
    permissions: [
      'read',
      'lock',
      'checkin',
      'restore',
      'force_unlock',
      'edit_policy',
      'view_audit',
    ],
  },
  {
    role: 'admin',
    permissions: [
      'read',
      'lock',
      'checkin',
      'restore',
      'force_unlock',
      'edit_policy',
      'manage_users',
      'manage_roles',
      'view_audit',
    ],
  },
]

export const Editable: Story = { args: { grants, canEdit: true } }
export const ReadOnly: Story = { args: { grants } }
export const Saving: Story = { args: { grants, canEdit: true, busy: true } }
export const Failed: Story = {
  args: { grants, canEdit: true, error: 'You cannot grant a permission you do not hold.' },
}
export const Mobile: Story = {
  args: { grants, canEdit: true },
  parameters: { viewport: { defaultViewport: 'mobile1' } },
}

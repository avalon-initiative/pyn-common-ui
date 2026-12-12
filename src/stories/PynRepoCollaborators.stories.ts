import type { Meta, StoryObj } from '@storybook/vue3'
import PynRepoCollaborators from '../components/PynRepoCollaborators.vue'
import { accessRoles, directRows } from './access-page-data'

const meta: Meta<typeof PynRepoCollaborators> = {
  title: 'Repository/PynRepoCollaborators',
  component: PynRepoCollaborators,
  args: {
    rows: directRows,
    count: directRows.length,
    roles: accessRoles,
    teams: ['engine', 'qa'],
    invites: [],
    canManage: true,
    canManageVisibility: true,
    baseRoleHref: '#',
    directPeople: 3,
    directTeams: 1,
    organization: 'studio',
    organizationHref: '#',
  },
  parameters: { layout: 'padded' },
}
export default meta
type Story = StoryObj<typeof PynRepoCollaborators>

export const Default: Story = {}
export const AddingPeople: Story = { args: { adding: 'people' } }
export const AddingTeams: Story = { args: { adding: 'teams' } }
export const Inviting: Story = { args: { inviting: true } }
export const InviteCreated: Story = { args: { inviteCode: 'pyn-invite-3f9a1c' } }
export const ReadOnly: Story = { args: { canManage: false, canManageVisibility: false } }
export const MoreToLoad: Story = { args: { hasMore: true } }
export const LoadingMore: Story = { args: { hasMore: true, loadingMore: true } }
export const MoreToLoadWithTotal: Story = { args: { hasMore: true, total: 120 } }

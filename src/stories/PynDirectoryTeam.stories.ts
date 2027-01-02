import type { Meta, StoryObj } from '@storybook/vue3'
import PynDirectoryTeam from '../components/PynDirectoryTeam.vue'
import { directoryTeam } from './directory-data'

const meta: Meta<typeof PynDirectoryTeam> = {
  title: 'Organization/PynDirectoryTeam',
  component: PynDirectoryTeam,
  args: { team: directoryTeam },
}
export default meta
type Story = StoryObj<typeof PynDirectoryTeam>

export const Default: Story = {}
export const NoMembers: Story = {
  args: { team: { ...directoryTeam, description: '', members: [] } },
}
export const Loading: Story = { args: { team: null, loading: true } }

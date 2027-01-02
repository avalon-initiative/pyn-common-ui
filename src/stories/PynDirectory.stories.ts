import type { Meta, StoryObj } from '@storybook/vue3'
import PynDirectory from '../components/PynDirectory.vue'
import { directoryPeople, directoryTeams, teamHref } from './directory-data'

const meta: Meta<typeof PynDirectory> = {
  title: 'Organization/PynDirectory',
  component: PynDirectory,
  args: { people: directoryPeople, teams: directoryTeams, teamHref },
}
export default meta
type Story = StoryObj<typeof PynDirectory>

export const People: Story = { args: { hasMore: true } }
export const Teams: Story = { args: { tab: 'teams' } }
export const Loading: Story = { args: { loading: true } }
export const Empty: Story = { args: { people: [] } }
export const Failed: Story = { args: { people: [], error: 'The directory could not be loaded.' } }

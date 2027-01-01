import type { Meta, StoryObj } from '@storybook/vue3'
import PynContextSidebar from '../components/PynContextSidebar.vue'
import { homeGroups, orgGroups, repoGroups, settingsGroups } from './nav-data'

const meta: Meta<typeof PynContextSidebar> = {
  title: 'Shell/PynContextSidebar',
  component: PynContextSidebar,
  parameters: { layout: 'fullscreen' },
  args: { collapsible: true },
}
export default meta
type Story = StoryObj<typeof PynContextSidebar>

export const Repository: Story = {
  args: { title: 'forge-game', subtitle: 'avalon', groups: repoGroups, current: 'code' },
}

export const Organization: Story = {
  args: { title: 'avalon', subtitle: 'Organization', groups: orgGroups, current: 'overview' },
}

/** The home page: global destinations and recent repositories with a search. */
export const Home: Story = {
  args: { title: 'root', subtitle: 'Personal account', groups: homeGroups, current: 'home' },
}

export const Settings: Story = {
  args: {
    title: 'forge-game',
    subtitle: 'Settings',
    groups: settingsGroups,
    current: 'labels',
    back: { href: '/avalon/forge-game', label: 'Back to repository' },
  },
}

export const Collapsed: Story = { args: { ...Repository.args, collapsed: true } }

/** The recent repositories and their search are left out. */
export const HomeCollapsed: Story = { args: { ...Home.args, collapsed: true } }

export const SettingsCollapsed: Story = { args: { ...Settings.args, collapsed: true } }

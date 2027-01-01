import type { Meta, StoryObj } from '@storybook/vue3'
import { ref } from 'vue'
import PynContextSidebar from '../components/PynContextSidebar.vue'
import PynFileView from '../components/PynFileView.vue'
import PynGlobalRail from '../components/PynGlobalRail.vue'
import PynRepoLanding from '../components/PynRepoLanding.vue'
import PynRepoShell from '../components/PynRepoShell.vue'
import PynShell from '../components/PynShell.vue'
import PynTopBar from '../components/PynTopBar.vue'
import type { RepoShellTab } from '../state/repo.state'
import { fileEntry, readmeText, treeEntries } from './file-data'
import { about, insightCommits } from './insights-data'
import { now, repo as landingRepo, rootListing, summary } from './landing-data'
import { globalItems, homeGroups, orgGroups, repoGroups, settingsGroups } from './nav-data'

const meta: Meta<typeof PynShell> = {
  title: 'Shell/Navigation',
  component: PynShell,
  parameters: { layout: 'fullscreen' },
}
export default meta
type Story = StoryObj<typeof PynShell>

interface Page {
  title: string
  subtitle: string
  groups: typeof repoGroups
  current: string
  rail?: string
  back?: { href: string; label: string }
  collapsed?: boolean
  home?: boolean
  /** A host that keeps the global rail beside the sidebar. */
  withRail?: boolean
  /** The code page's content: the file list with its README, or a file beside the tree. */
  code?: 'root' | 'file'
}

const owners = [
  { name: 'root', kind: 'user' as const },
  { name: 'avalon', kind: 'org' as const },
]

const tabs: RepoShellTab[] = [
  { section: '', label: 'Code' },
  { section: 'pulls', label: 'Pull requests' },
  { section: 'locks', label: 'Locks' },
  { section: 'branches', label: 'Branches' },
  { section: 'history', label: 'History' },
]

const page = (p: Page): Story => ({
  render: () => ({
    components: {
      PynShell,
      PynTopBar,
      PynGlobalRail,
      PynContextSidebar,
      PynRepoShell,
      PynRepoLanding,
      PynFileView,
    },
    setup: () => ({
      p,
      globalItems,
      owners,
      collapsed: ref(!!p.collapsed),
      tabs,
      now,
      facts: [
        { value: '8h leases' },
        { label: 'your role', value: 'admin' },
        { value: 'organization' },
      ],
      social: {
        watch: { active: true, count: 1, menu: [{ id: 'all', label: 'All activity' }] },
        fork: { count: 0, menu: [{ id: 'new', label: 'Create a fork' }] },
        star: { count: 0 },
      },
      root: {
        repo: landingRepo,
        path: '',
        listing: rootListing,
        summary,
        about,
        commits: insightCommits,
        readme: { name: 'README.md', path: 'README.md', text: readmeText },
        branches: [{ name: 'main', isDefault: true }],
        branchesHref: '/avalon/forge-game/branches',
        tagsHref: '/avalon/forge-game/tags',
        tagCount: 0,
        goToFile: true,
        httpsUrl: 'https://pyn.example.com/avalon/forge-game',
      },
      file: {
        owner: 'avalon',
        name: 'forge-game',
        path: fileEntry.path,
        entry: fileEntry,
        tree: treeEntries,
        expanded: ['Content', 'Source'],
        branches: [{ name: 'main', isDefault: true }],
        body: { kind: 'markdown', text: readmeText },
      },
    }),
    template: `
      <PynShell :wide="p.code === 'file'" :collapsed="collapsed">
        <template #top="{ openNav, navOpen }">
          <PynTopBar user="root" theme="system" :current-owner="p.home ? 'root' : 'avalon'" :repo="p.title === 'forge-game' ? 'forge-game' : undefined" :owners="owners" external-menu :menu-open="navOpen" @menu="openNav" />
        </template>
        <template v-if="p.withRail" #rail="{ collapsed: folded }">
          <PynGlobalRail :items="globalItems" :current="p.rail" :collapsed="folded" :sections="p.home ? undefined : p.groups" :section-current="p.current" :sections-label="p.title" :back="p.back" @expand="collapsed = false" />
        </template>
        <template #sidebar="{ drawer, collapsed: icons }">
          <PynContextSidebar :title="p.title" :subtitle="p.subtitle" :groups="p.groups" :current="p.current" :back="p.back" :collapsed="icons && !p.withRail" :collapsible="!drawer" :inline="drawer" @collapse="collapsed = true" @expand="collapsed = false" />
        </template>
        <PynRepoShell v-if="p.code" owner="avalon" name="forge-game" visibility="public" current="" :tabs="tabs" :locked-count="2" :pull-count="1" :facts="facts" :social="social" hide-lock-strip>
          <PynRepoLanding v-if="p.code === 'root'" v-bind="root" me="jamie" :now="now" />
          <PynFileView v-else v-bind="file" me="jamie" :now="now" />
        </PynRepoShell>
        <h1 v-else>{{ p.home ? 'Home' : p.title }}</h1>
      </PynShell>`,
  }),
})

/** The personal items that start the sidebar on every page. */
const you = {
  id: 'you',
  items: globalItems.slice(0, 4).map((item) => ({ ...item, id: `you-${item.id}` })),
}

const repo = { title: 'forge-game', subtitle: 'avalon', groups: [you, ...repoGroups] }

/** A code page: one sidebar and the repository tabs. */
export const RepositoryCode = page({ ...repo, current: 'code', code: 'root' })

/** The file tree, breadcrumbs and Go to file beside the rail and sidebar. */
export const RepositoryFile = page({ ...repo, current: 'code', code: 'file' })

/** Other repository pages show no tabs. */
export const RepositoryIssues = page({ ...repo, current: 'issues' })

export const Collapsed = page({ ...repo, current: 'code', code: 'root', collapsed: true })

export const RepositorySettings = page({
  ...repo,
  subtitle: 'Settings',
  groups: [you, ...settingsGroups],
  current: 'labels',
  back: { href: '/avalon/forge-game', label: 'Back to repository' },
})

const org = {
  title: 'avalon',
  subtitle: 'Organization',
  groups: orgGroups,
  current: 'overview',
}

export const Organization = page(org)

export const OrganizationCollapsed = page({ ...org, collapsed: true })

/** The way back stays when the sidebar folds, and a section without an icon shows its first letters. */
export const SettingsCollapsed = page({
  ...repo,
  subtitle: 'Settings',
  groups: [you, ...settingsGroups].map((g) => ({
    ...g,
    items: g.id === 'you' ? g.items : g.items.map((item) => ({ ...item, icon: undefined })),
  })),
  current: 'labels',
  back: { href: '/avalon/forge-game', label: 'Back to repository' },
  collapsed: true,
})

const home = {
  title: 'root',
  subtitle: 'Personal account',
  groups: homeGroups,
  current: 'home',
  home: true,
}

export const Home = page(home)

export const HomeCollapsed = page({ ...home, collapsed: true })

/** The global rail beside the sidebar, which collapsing folds into. */
export const WithRail = page({
  ...repo,
  groups: repoGroups,
  current: 'code',
  rail: 'repos',
  withRail: true,
})

/** Below 40rem the menu button opens the sidebar in a drawer. */
export const Phone: Story = {
  ...page({ ...repo, current: 'issues' }),
  globals: { viewport: { value: 'mobile1' } },
  play: async ({ canvasElement }) => {
    canvasElement.querySelector<HTMLButtonElement>('[data-menu-button]')?.click()
  },
}

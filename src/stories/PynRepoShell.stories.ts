import type { Meta, StoryObj } from '@storybook/vue3'
import PynRepoShell from '../components/PynRepoShell.vue'
import PynBranchBar from '../components/PynBranchBar.vue'
import PynBreadcrumb from '../components/PynBreadcrumb.vue'
import PynButton from '../components/PynButton.vue'
import PynCloneMenu from '../components/PynCloneMenu.vue'
import { repoShellTabs } from '../state/repo.state'

const admin = ['read', 'manage_users', 'manage_roles', 'view_audit']

const meta: Meta<typeof PynRepoShell> = {
  title: 'Repository/PynRepoShell',
  component: PynRepoShell,
  args: {
    owner: 'studio',
    name: 'game',
    visibility: 'private',
    tabs: repoShellTabs(admin, true),
    current: '',
  },
  render: (args) => ({
    components: { PynRepoShell, PynButton },
    setup: () => ({ args }),
    template: `<PynRepoShell v-bind="args">
      <template #actions><PynButton label="Clone" /></template>
      <p>Page content</p>
    </PynRepoShell>`,
  }),
}
export default meta
type Story = StoryObj<typeof PynRepoShell>

export const Default: Story = {}
export const Counts: Story = {
  args: {
    tabs: [
      { section: '', label: 'Code' },
      { section: 'locks', label: 'Locks', count: 3 },
      { section: 'history', label: 'History' },
      { section: 'settings', label: 'Settings' },
    ],
    current: 'locks',
  },
}
export const PullRequestCount: Story = {
  args: {
    tabs: [
      { section: '', label: 'Code' },
      { section: 'pulls', label: 'Pull requests' },
      { section: 'locks', label: 'Locks' },
      { section: 'history', label: 'History' },
    ],
    pullCount: 3,
    lockedCount: 2,
    current: 'pulls',
  },
}
export const PublicReader: Story = {
  args: { visibility: 'public', tabs: repoShellTabs(['read'], false), current: 'history' },
}
export const WithInsights: Story = {
  args: { tabs: repoShellTabs(admin, true, { insights: true }), current: 'insights' },
}
export const SettingsOpen: Story = { args: { current: 'settings/members' } }
export const NoAccess: Story = { args: { tabs: undefined } }
export const HidePath: Story = { args: { hidePath: true } }
export const OnBranch: Story = { args: { branch: 'feature/levels' } }
export const LockStrip: Story = {
  args: { lockedCount: 3, lockHolders: ['jamie', 'riley', 'sam', 'alex', 'lee'], current: 'locks' },
}
export const HiddenLockStrip: Story = {
  args: { lockedCount: 2, lockHolders: ['jamie'], hideLockStrip: true },
}
export const OneLock: Story = { args: { lockedCount: 1, lockHolders: ['jamie'] } }
/** Only the tabs that do not fit the width move into More; the current one stays shown. */
export const MoreMenu: Story = {
  args: { current: 'settings' },
  render: (args) => ({
    components: { PynRepoShell },
    setup: () => ({ args }),
    template: `<div style="max-width: 24rem"><PynRepoShell v-bind="args"><p>Page content</p></PynRepoShell></div>`,
  }),
}
/** Every tab inline on a wide page; at mid and narrow widths the ones that do not fit move into More. */
export const ManyTabs: Story = {
  args: {
    tabs: [
      { section: '', label: 'Code' },
      { section: 'pulls', label: 'Pull requests' },
      { section: 'locks', label: 'Locks' },
      { section: 'branches', label: 'Branches' },
      { section: 'history', label: 'History' },
      { section: 'insights', label: 'Insights' },
      { section: 'audit', label: 'Audit log', icon: 'file' },
      { section: 'settings', label: 'Settings' },
    ],
    pullCount: 4,
    lockedCount: 2,
    hideLockStrip: true,
    current: 'insights',
    social: { watch: { count: 2 }, fork: { count: 1 }, star: { count: 12 } },
  },
}
export const LockPending: Story = { args: { lockPending: true } }

export const HeaderActions: Story = {
  args: {
    social: {
      watch: { count: 0, menu: [{ id: 'all', label: 'All activity', checked: true }] },
      fork: { count: 1 },
      star: { count: 3, menu: [{ id: 'lists', label: 'Add to a list' }] },
    },
  },
  render: (args) => ({
    components: { PynRepoShell, PynCloneMenu },
    setup: () => ({ args }),
    template: `<PynRepoShell v-bind="args">
      <template #actions><PynCloneMenu https-url="https://pyn.example.com/studio/game.pyn" command="pyn clone studio/game" /></template>
      <p>Page content</p>
    </PynRepoShell>`,
  }),
}
/** Signed in: Watching and Fork with carets plus Star, which stay on one row at 390 px. */
export const FullSocial: Story = {
  args: {
    social: {
      watch: {
        count: 3,
        active: true,
        text: 'Watching',
        menu: [{ id: 'all', label: 'All activity', checked: true }],
      },
      fork: { count: 12 },
      forks: [],
      star: { count: 128, active: true },
    },
  },
}
export const SocialOnly: Story = {
  args: { social: { star: { count: 2, active: true } } },
}
export const WithOwner: Story = { args: { showOwner: true } }
export const WithIcon: Story = {
  args: {
    iconUrl:
      'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8"><rect width="8" height="8" fill="%23c84"/></svg>',
    ownerAvatarUrl:
      'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8"><rect width="8" height="8" fill="%234a7"/></svg>',
    showOwner: true,
  },
}

const branches = [
  { name: 'main', isDefault: true, updatedAt: '2026-10-08T10:00:00Z' },
  { name: 'feature/rig-update', updatedAt: '2026-10-05T09:30:00Z' },
  { name: 'release/1.0', updatedAt: '2026-09-20T16:00:00Z' },
]

const codeTab = (args: object) => ({
  components: { PynRepoShell, PynBranchBar, PynBreadcrumb, PynCloneMenu },
  setup: () => ({
    args,
    branches,
    crumbs: [
      { label: 'game', href: '/studio/game' },
      { label: 'assets', href: '/studio/game/tree/assets' },
      { label: 'characters' },
    ],
    now: new Date('2026-10-08T12:00:00Z'),
  }),
  template: `<div style="min-height: 24rem">
    <PynRepoShell v-bind="args">
      <PynBranchBar branch="main" :branches="branches" branches-href="/studio/game/branches" :branch-count="3" :now="now">
        <PynBreadcrumb :crumbs="crumbs" />
        <template #actions><PynCloneMenu https-url="https://pyn.example.com/studio/game.pyn" command="pyn clone studio/game" /></template>
      </PynBranchBar>
    </PynRepoShell>
  </div>`,
})

export const CodeTab: Story = { args: { lockedCount: 2, lockHolders: ['jamie'] }, render: codeTab }
export const CodeTabPickerOpen: Story = {
  render: codeTab,
  play: async ({ canvasElement }) => {
    canvasElement.querySelector<HTMLButtonElement>('button[aria-haspopup=listbox]')?.click()
    await new Promise((resolve) => setTimeout(resolve))
  },
}
export const Facts: Story = {
  args: {
    facts: [
      { label: 'lease', value: '8h', title: 'Locks expire after 8 hours' },
      { label: 'role', value: 'admin' },
      { label: 'org', value: 'studio' },
    ],
  },
}

export const FactsWithEmptyActions: Story = {
  render: (args) => ({
    components: { PynRepoShell },
    setup: () => ({ args }),
    template: `<PynRepoShell v-bind="args">
      <template #actions><span v-if="false">hidden</span></template>
      <p>Page content</p>
    </PynRepoShell>`,
  }),
  args: {
    ...Facts.args,
  },
}

export const Fork: Story = {
  args: {
    owner: 'alice',
    forkOf: { owner: 'studio', name: 'game' },
    social: {
      watch: { count: 1 },
      fork: { count: 0 },
      star: { count: 0 },
      forks: [],
    },
  },
}

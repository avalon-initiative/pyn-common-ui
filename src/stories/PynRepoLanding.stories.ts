import type { Meta, StoryObj } from '@storybook/vue3'
import { ref } from 'vue'
import PynBranchCompare from '../components/PynBranchCompare.vue'
import PynRepoLanding from '../components/PynRepoLanding.vue'
import PynRepoShell from '../components/PynRepoShell.vue'
import { repoShellTabs } from '../state/repo.state'
import { readmeText } from './file-data'
import {
  folderListing,
  longAbout,
  now,
  outsiderRootListing,
  outsiderSummary,
  repo,
  rootEntries,
  rootListing,
  summary,
} from './landing-data'
import { pickerTags, viewedCommit } from './tags-page-data'

const meta: Meta<typeof PynRepoLanding> = {
  title: 'Browse/PynRepoLanding',
  component: PynRepoLanding,
  parameters: { layout: 'fullscreen' },
  args: { repo, path: '', listing: rootListing, summary, me: 'jamie', now },
}
export default meta
type Story = StoryObj<typeof PynRepoLanding>

/** The repository root: file table and right rail. */
export const Root: Story = {}
export const Folder: Story = { args: { path: 'Content/Levels', listing: folderListing } }
export const EmptyRepository: Story = {
  args: {
    listing: { path: '', entries: [] },
    summary: {
      ...summary,
      files: 0,
      exclusive_files: 0,
      shared_files: 0,
      updated_at: null,
      locks: [],
      activity: [],
    },
    httpsUrl: 'https://pyn.example.com/acme/castle-quest.pyn',
    cloneCommand: 'pyn clone acme/castle-quest',
  },
}
export const PolicyFileOnly: Story = {
  args: {
    policyOnly: true,
    listing: { path: '', entries: [{ ...rootEntries[0]!, name: '.pyn', path: '.pyn' }] },
    httpsUrl: 'https://pyn.example.com/studio/game.pyn',
  },
}
export const MissingFolder: Story = { args: { path: 'Content/Gone', listing: null, missing: true } }
export const Loading: Story = { args: { listing: null, summary: null } }
export const WithReadme: Story = {
  args: { readme: { name: 'README.md', path: 'README.md', text: readmeText } },
}
export const OnBranch: Story = {
  args: { branch: 'feature/levels', path: 'Content/Levels', listing: folderListing },
}
export const WithBranches: Story = {
  args: {
    branches: [
      { name: 'main', isDefault: true },
      { name: 'feature/levels', ahead: 4, behind: 1 },
      { name: 'fix/lighting', ahead: 2 },
      { name: 'old/prototype', updatedAt: '2026-08-01T10:00:00Z' },
    ],
    branchesHref: '/studio/game/branches',
  },
}
export const SeparateRailBranches: Story = {
  args: {
    branches: [
      { name: 'main', isDefault: true },
      ...Array.from({ length: 8 }, (_, i) => ({ name: `feature/part-${i + 1}`, ahead: i + 1 })),
    ],
    railBranches: [
      { name: 'main', isDefault: true },
      { name: 'feature/part-1', ahead: 1 },
    ],
    branchesHref: '/studio/game/branches',
  },
}
export const BranchesLinkOnly: Story = { args: { branchesHref: '/studio/game/branches' } }
export const WithAbout: Story = {
  args: {
    about: {
      description: 'An action game about a haunted castle.',
      links: [{ name: 'Site', url: 'https://castle-quest.example.com' }],
      topics: ['unreal', 'game'],
    },
    cloneCommand: 'pyn clone acme/castle-quest',
  },
}

/** The pencil beside About opens the edit dialog; the app closes it after a save. */
export const EditAbout: Story = {
  args: {
    about: {
      description: 'An action game about a haunted castle.',
      links: [
        { name: 'Site', url: 'https://castle-quest.example.com' },
        { name: 'Docs', url: 'https://docs.castle-quest.example.com' },
      ],
      topics: ['unreal', 'game'],
      canEdit: true,
    },
  },
  render: (args) => ({
    components: { PynRepoLanding },
    setup: () => ({ args, editing: ref(false) }),
    template: '<PynRepoLanding v-bind="args" v-model:about-editing="editing" />',
  }),
}

const toolbarArgs = {
  branches: [
    { name: 'main', isDefault: true, updatedAt: '2026-10-08T10:00:00Z' },
    { name: 'feature/levels', ahead: 4, behind: 1, updatedAt: '2026-10-05T09:30:00Z' },
    { name: 'fix/lighting', ahead: 2, updatedAt: '2026-10-02T09:30:00Z' },
  ],
  branchesHref: '/acme/castle-quest/branches',
  httpsUrl: 'https://pyn.example.com/acme/castle-quest.pyn',
  cloneCommand: 'pyn clone acme/castle-quest',
}
const tick = () => new Promise((resolve) => setTimeout(resolve))

/** Branch picker, Branches link and Clone menu in the toolbar. */
export const Toolbar: Story = { args: toolbarArgs }
export const ToolbarFolder: Story = {
  args: { ...toolbarArgs, path: 'Content/Levels', listing: folderListing },
}
export const ToolbarPickerOpen: Story = {
  args: toolbarArgs,
  parameters: { docs: { story: { height: '420px' } } },
  play: async ({ canvasElement }) => {
    canvasElement.querySelector<HTMLButtonElement>('button')!.click()
    await tick()
  },
}
export const ToolbarBranchesLoading: Story = {
  args: { ...toolbarArgs, branches: undefined, branchesLoading: true },
}
export const ToolbarBranchesError: Story = {
  args: { ...toolbarArgs, branches: undefined, branchesError: 'Could not load branches.' },
}

/** The toolbar keeps the Branches link and the picker's View all; the rail panel is hidden. */
export const HiddenRailBranches: Story = {
  args: { ...toolbarArgs, goToFile: true, hideRailBranches: true },
}

/** The whole repository page: toolbar, file table, README tabs and the About rail. */
export const FullPage: Story = {
  args: {
    ...toolbarArgs,
    goToFile: true,
    downloadZip: true,
    sshUrl: 'ssh://git@pyn.example.com/acme/castle-quest.pyn',
    branchesHref: '/acme/castle-quest/branches',
    readme: { name: 'README.md', path: 'README.md', text: readmeText },
    readmeOthers: [
      {
        name: 'CONTRIBUTING.md',
        path: 'CONTRIBUTING.md',
        text: '# Contributing\n\nOpen an issue first.',
      },
    ],
    about: {
      description: 'An action game about a haunted castle.',
      links: [{ name: 'Site', url: 'https://castle-quest.example.com' }],
      stars: 12,
      watching: 3,
      forks: 1,
      topics: ['unreal', 'game'],
      languages: [
        { name: 'C++', bytes: 812000 },
        { name: 'C#', bytes: 96000 },
        { name: 'Shell', bytes: 2000 },
      ],
    },
  },
}
export const FullPageNarrow: Story = {
  args: FullPage.args,
  globals: { viewport: { value: 'mobile1' } },
}
export const AboutPlaceholders: Story = { args: { about: {} } }

/** A long About rail grows with its content and scrolls with the page, as on GitHub. */
export const LongAbout: Story = {
  args: { ...FullPage.args, about: longAbout, activityMax: 10 },
}
export const LongAboutNarrow: Story = {
  args: LongAbout.args,
  globals: { viewport: { value: 'mobile1' } },
}
export const TagsLinked: Story = {
  args: { ...toolbarArgs, tagsHref: '/acme/castle-quest/tags', tagCount: 4 },
}

/** The branch comparison sits under the toolbar with the standard gap. */
export const BranchComparison: Story = {
  args: { ...toolbarArgs, branch: 'feature/levels' },
  render: (args) => ({
    components: { PynRepoLanding, PynBranchCompare },
    setup: () => ({ args }),
    template: `<PynRepoLanding v-bind="args">
      <template #compare><PynBranchCompare base="main" head="feature/levels" status="ahead" :ahead="4" :behind="0" /></template>
    </PynRepoLanding>`,
  }),
}

/** Header, tabs, toolbar, file table, README and About rail together. */
export const WholePage: Story = {
  args: FullPage.args,
  parameters: { layout: 'padded' },
  render: (args) => ({
    components: { PynRepoShell, PynRepoLanding },
    setup: () => ({
      args,
      tabs: repoShellTabs(['read', 'manage_users', 'manage_roles', 'view_audit'], true),
      social: {
        watch: { count: 0, menu: [{ id: 'all', label: 'All activity', checked: true }] },
        fork: { count: 1 },
        star: { count: 3, menu: [{ id: 'lists', label: 'Add to a list' }] },
      },
    }),
    template: `<PynRepoShell owner="acme" name="castle-quest" visibility="public" :tabs="tabs" current="" :social="social">
      <PynRepoLanding v-bind="args" />
    </PynRepoShell>`,
  }),
}

/** The toolbar picker with its Tags tab open. */
export const ToolbarTagsTab: Story = {
  args: { ...toolbarArgs, tags: pickerTags, tagsHref: '/acme/castle-quest/tags', tagCount: 3 },
  parameters: { docs: { story: { height: '420px' } } },
  play: async ({ canvasElement }) => {
    canvasElement.querySelector<HTMLButtonElement>('button')!.click()
    await tick()
    canvasElement.querySelector<HTMLButtonElement>('[data-tab=tags]')!.click()
    await tick()
  },
}
export const ToolbarOnATag: Story = {
  args: { ...ToolbarTagsTab.args, branch: 'v0.1.1', currentKind: 'tag' },
}
export const ToolbarAtACommit: Story = {
  args: { ...ToolbarTagsTab.args, branch: viewedCommit, currentKind: 'commit' },
}
/** An outsider to a public repository: locks without holders or leases, activity without actors. */
export const Outsider: Story = {
  args: { me: undefined, listing: outsiderRootListing, summary: outsiderSummary },
}

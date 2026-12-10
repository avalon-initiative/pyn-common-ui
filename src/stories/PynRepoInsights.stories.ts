import type { Meta, StoryObj } from '@storybook/vue3'
import { ref } from 'vue'
import PynRepoInsights from '../components/PynRepoInsights.vue'
import PynRepoShell from '../components/PynRepoShell.vue'
import { repoShellTabs } from '../state/repo.state'
import { insightCommits, insightUsage } from './insights-data'
import { longAbout, now, outsiderSummary, repo, summary } from './landing-data'

const about = {
  description: 'An action game about a haunted castle.',
  links: [{ name: 'Site', url: 'https://castle-quest.example.com' }],
  topics: ['unreal', 'game'],
  stars: 12,
  watching: 3,
  forks: 1,
  languages: [
    { name: 'C++', bytes: 812000 },
    { name: 'C#', bytes: 96000 },
    { name: 'Shell', bytes: 2000 },
  ],
}

const meta: Meta<typeof PynRepoInsights> = {
  title: 'Browse/PynRepoInsights',
  component: PynRepoInsights,
  args: { repo, summary, commits: insightCommits, usage: insightUsage, about, me: 'jamie', now },
}
export default meta
type Story = StoryObj<typeof PynRepoInsights>

export const Default: Story = {}
export const Loading: Story = { args: { summary: null, commits: null, usage: undefined } }
export const NewRepository: Story = {
  args: {
    summary: {
      ...summary,
      files: 0,
      exclusive_files: 0,
      shared_files: 0,
      updated_at: null,
      locks: [],
      activity: [],
    },
    commits: [],
    usage: { ...insightUsage, stored_bytes: 0, lfs_bytes: 0, files: 0, revisions: 0 },
    about: {},
  },
}
export const Errors: Story = {
  args: {
    summary: null,
    summaryError: 'Could not load the repository summary.',
    commits: null,
    commitsError: 'Could not load commits.',
    usage: null,
    usageError: 'Could not load storage usage.',
  },
}
export const TruncatedCommits: Story = { args: { commitsTruncated: true } }
/** An outsider to a public repository: locks without holders or leases, activity without actors. */
export const Outsider: Story = { args: { me: undefined, summary: outsiderSummary } }
export const LongAbout: Story = { args: { about: longAbout } }
export const Narrow: Story = { globals: { viewport: { value: 'mobile1' } } }

/** The pencil beside About opens the edit dialog; the app closes it after a save. */
export const EditAbout: Story = {
  args: { about: { ...about, canEdit: true } },
  render: (args) => ({
    components: { PynRepoInsights },
    setup: () => ({ args, editing: ref(false) }),
    template: '<PynRepoInsights v-bind="args" v-model:about-editing="editing" />',
  }),
}

/** Under the repository header, with Insights as the current tab. */
export const WholePage: Story = {
  render: (args) => ({
    components: { PynRepoShell, PynRepoInsights },
    setup: () => ({
      args,
      tabs: repoShellTabs(['read'], false, { insights: true }),
    }),
    template: `<PynRepoShell owner="acme" name="castle-quest" visibility="private" :tabs="tabs" current="insights">
      <PynRepoInsights v-bind="args" />
    </PynRepoShell>`,
  }),
}

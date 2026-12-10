import type { Meta, StoryObj } from '@storybook/vue3'
import PynRepoInsights from '../components/PynRepoInsights.vue'
import PynRepoShell from '../components/PynRepoShell.vue'
import { repoShellTabs } from '../state/repo.state'
import { busySummary, insightCommits, insightUsage } from './insights-data'
import { now, outsiderSummary, repo, summary } from './landing-data'

const meta: Meta<typeof PynRepoInsights> = {
  title: 'Browse/PynRepoInsights',
  component: PynRepoInsights,
  args: { repo, summary, commits: insightCommits, usage: insightUsage, me: 'jamie', now },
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
/** Far more locks and activity than are listed, with paths that are cut after three lines. */
export const Busy: Story = { args: { summary: busySummary, commitsTruncated: true } }
export const Narrow: Story = { globals: { viewport: { value: 'mobile1' } } }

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

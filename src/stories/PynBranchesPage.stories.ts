import { ref } from 'vue'
import type { Meta, StoryObj } from '@storybook/vue3'
import PynBranchesPage from '../components/PynBranchesPage.vue'
import { branchesPageBranches } from './branches-page-data'

const hrefs = {
  branches: '/alice/game/branches',
  yours: '/alice/game/branches/yours',
  active: '/alice/game/branches/active',
  stale: '/alice/game/branches/stale',
  all: '/alice/game/branches/all',
}
const meta: Meta<typeof PynBranchesPage> = {
  title: 'Browse/PynBranchesPage',
  component: PynBranchesPage,
  args: {
    now: new Date('2026-11-22T12:00:00Z'),
    branches: branchesPageBranches,
    defaultBranch: 'main',
    hrefs,
    canDelete: true,
  },
}
export default meta
type Story = StoryObj<typeof PynBranchesPage>

export const Default: Story = {}
export const WithFilters: Story = {
  args: {
    yours: ['level-3-rework', 'audio-pass'],
    active: ['dependabot/npm/vite-5', 'level-3-rework'],
    stale: ['old-experiment'],
  },
}
/** The folded Stale branches group opened. */
export const StaleOpen: Story = {
  args: WithFilters.args,
  play: async ({ canvasElement }) => {
    canvasElement.querySelector<HTMLDetailsElement>('details[data-collapsed]')!.open = true
  },
}
export const Yours: Story = {
  args: { ...WithFilters.args, view: 'yours' },
}
export const AllBranches: Story = { args: { view: 'all' } }
export const Searching: Story = { args: { query: 'level' } }
export const NoMatches: Story = { args: { query: 'zzz' } }
export const ReadOnly: Story = { args: { canDelete: false, canCreate: false } }
export const Loading: Story = { args: { loading: true } }
export const Failed: Story = { args: { error: 'Could not load branches.' } }
export const Mobile: Story = {
  args: WithFilters.args,
  parameters: { viewport: { defaultViewport: 'mobile1' } },
}
export const Renamable: Story = {
  args: { canRename: true },
  play: async ({ canvasElement }) => {
    canvasElement.querySelector<HTMLButtonElement>('[aria-label^="More actions for"]')!.click()
    await new Promise((resolve) => setTimeout(resolve))
  },
}
export const MorePages: Story = { args: { ...WithFilters.args, hasMore: true } }
export const LoadingMore: Story = { args: { ...WithFilters.args, hasMore: true, busy: true } }
/** Without `hrefs`, the views switch in place through `v-model:view`. */
export const ViewsInPlace: Story = {
  args: { ...WithFilters.args, hrefs: undefined, hasMore: true },
  render: (args) => ({
    components: { PynBranchesPage },
    setup: () => ({ args, view: ref(args.view ?? 'branches') }),
    template: `<PynBranchesPage v-bind="args" v-model:view="view" />`,
  }),
}

const withPulls = branchesPageBranches.map((b, i) => {
  const pulls = [
    undefined,
    { number: 12, state: 'open' as const, href: '#' },
    { number: 7, state: 'merged' as const, href: '#' },
    { number: 13, state: 'open' as const, draft: true, href: '#' },
  ]
  return { ...b, pull: pulls[i % pulls.length] }
})
/** A pull request column; a merged branch gets Delete as its main action. */
export const WithPullRequests: Story = {
  args: { branches: withPulls, canDelete: true },
}
export const PullRequestsOnPhone: Story = {
  ...WithPullRequests,
  parameters: { viewport: { defaultViewport: 'mobile1' } },
}
export const MergedReadOnly: Story = { args: { ...WithPullRequests.args, canDelete: false } }

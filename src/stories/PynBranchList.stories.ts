import type { Meta, StoryObj } from '@storybook/vue3'
import PynBranchList from '../components/PynBranchList.vue'

const now = new Date('2026-11-22T12:00:00Z')
const meta: Meta<typeof PynBranchList> = {
  title: 'Browse/PynBranchList',
  component: PynBranchList,
  args: {
    now,
    branches: [
      { name: 'main', isDefault: true, updatedAt: '2026-11-22T10:00:00Z', href: '/alice/game' },
      {
        name: 'level-3-rework',
        ahead: 4,
        behind: 1,
        updatedAt: '2026-11-20T09:00:00Z',
        href: '/alice/game/tree/level-3-rework',
        compareHref: '/alice/game/compare/main...level-3-rework',
      },
      {
        name: 'audio-pass',
        ahead: 0,
        behind: 12,
        updatedAt: '2026-10-01T09:00:00Z',
        href: '/alice/game/tree/audio-pass',
        compareHref: '/alice/game/compare/main...audio-pass',
      },
    ],
  },
}
export default meta
type Story = StoryObj<typeof PynBranchList>

export const Default: Story = {}
export const DefaultByName: Story = {
  args: {
    defaultBranch: 'trunk',
    branches: [{ name: 'trunk' }, { name: 'topic', ahead: 1, behind: 0 }],
  },
}
export const Empty: Story = { args: { branches: [] } }
export const Loading: Story = { args: { loading: true } }
export const Failed: Story = { args: { error: 'Could not load branches.' } }
/** The server stopped counting at 1000, so the capped count reads "1000+". */
export const CappedCounts: Story = {
  args: {
    branches: [
      { name: 'main', isDefault: true, href: '/alice/game' },
      { name: 'rewrite', ahead: 1000, behind: 7, countsCapped: true, href: '#', compareHref: '#' },
    ],
  },
}
export const LongNames: Story = {
  args: {
    branches: [
      {
        name: 'feature/an-extraordinarily-long-branch-name-that-keeps-going-and-going',
        ahead: 2,
        behind: 3,
        updatedAt: '2026-11-21T09:00:00Z',
        href: '#',
        compareHref: '#',
      },
    ],
  },
  parameters: { viewport: { defaultViewport: 'mobile1' } },
}

const pulls = [
  { name: 'open-pr', pull: { number: 12, state: 'open' as const, href: '/alice/game/pulls/12' } },
  { name: 'draft-pr', pull: { number: 13, state: 'open' as const, draft: true } },
  {
    name: 'closed-pr',
    pull: { number: 9, state: 'closed' as const, href: '/alice/game/pulls/9' },
  },
]
export const WithPullRequests: Story = {
  args: {
    branches: [
      ...pulls.map((b) => ({ ...b, ahead: 2, behind: 0, compareHref: '/c' })),
      {
        name: 'merged-pr',
        ahead: 0,
        behind: 3,
        compareHref: '/c',
        deletable: true,
        pull: { number: 7, state: 'merged' as const, href: '/alice/game/pulls/7' },
      },
    ],
  },
}
export const MergedWithDelete: Story = {
  args: {
    branches: [
      {
        name: 'a-merged-branch-with-a-rather-long-name-for-a-phone',
        deletable: true,
        compareHref: '/c',
        pull: { number: 7, state: 'merged', href: '/alice/game/pulls/7' },
      },
    ],
  },
}

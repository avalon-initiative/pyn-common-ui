import { ref } from 'vue'
import type { Meta, StoryObj } from '@storybook/vue3'
import PynLocksPage from '../components/PynLocksPage.vue'
import { lockRowFromMine } from '../state/locks-page.state'
import { locksPageLocks, locksPageNow, outsiderLocks } from './locks-page-data'

const hrefs = {
  all: '/alice/game/locks',
  mine: '/alice/game/locks/mine',
  expiring: '/alice/game/locks/expiring',
  stale: '/alice/game/locks/stale',
}
const meta: Meta<typeof PynLocksPage> = {
  title: 'Repository/PynLocksPage',
  component: PynLocksPage,
  args: { locks: locksPageLocks, now: locksPageNow, me: 'alice', hrefs },
}
export default meta
type Story = StoryObj<typeof PynLocksPage>

export const Default: Story = {}
export const AdminCanForce: Story = { args: { canForce: true } }
export const Mine: Story = { args: { view: 'mine' } }
export const ExpiringSoon: Story = { args: { view: 'expiring' } }
export const Stale: Story = { args: { view: 'stale', canForce: true } }
export const SignedOut: Story = { args: { me: undefined } }
/** A public repository hides the holders from outsiders. */
export const Nameless: Story = {
  args: {
    me: undefined,
    locks: locksPageLocks.map((l) => ({ ...l, owner: undefined, identity: undefined })),
  },
}
export const NamelessMobile: Story = {
  args: { ...Nameless.args },
  parameters: { viewport: { defaultViewport: 'mobile1' } },
}
/** An outsider to a public repository sees neither holders nor leases. */
export const Outsider: Story = { args: { me: undefined, locks: outsiderLocks } }
export const OutsiderMobile: Story = {
  args: { ...Outsider.args },
  parameters: { viewport: { defaultViewport: 'mobile1' } },
}
export const Searching: Story = { args: { query: 'art' } }
export const NoMatches: Story = { args: { query: 'zzz' } }
export const Empty: Story = { args: { locks: [] } }
export const Loading: Story = { args: { loading: true } }
export const Failed: Story = { args: { error: 'Could not load locks.' } }
export const ReleaseFailed: Story = {
  args: {
    locks: locksPageLocks.map((l, i) =>
      i === 0 ? { ...l, error: 'The lock changed hands before it could be released.' } : l,
    ),
  },
}
export const Personal: Story = {
  args: {
    title: 'Your locks',
    locks: [
      lockRowFromMine(
        {
          owner: 'studio',
          name: 'game',
          path: 'Content/Maps/Main.umap',
          acquired_at: '2026-11-22T09:00:00Z',
          expires_at: '2026-11-22T15:42:00Z',
        },
        'alice',
      ),
      lockRowFromMine(
        {
          owner: 'studio',
          name: 'trailer',
          path: 'Edit/Cut-3.prproj',
          acquired_at: '2026-11-22T11:00:00Z',
          expires_at: '2026-11-22T12:20:00Z',
        },
        'alice',
      ),
    ],
  },
}
export const PersonalBulk: Story = { args: { ...Personal.args, bulk: true } }
export const BulkInRepository: Story = { args: { bulk: true, canForce: true } }
export const Mobile: Story = {
  args: { canForce: true },
  parameters: { viewport: { defaultViewport: 'mobile1' } },
}
export const PersonalMobile: Story = {
  args: { ...Personal.args, bulk: true },
  parameters: { viewport: { defaultViewport: 'mobile1' } },
}
export const WithLimitAndRenew: Story = { args: { lockLimit: 5, renewable: true } }
export const AtLimit: Story = { args: { lockLimit: 1, renewable: true, view: 'mine' } }
export const MorePages: Story = { args: { hasMore: true, lockLimit: 50, heldCount: 34 } }
export const LoadingMore: Story = { args: { hasMore: true, busy: true } }
/** Without `hrefs`, the views switch in place through `v-model:view`. */
export const ViewsInPlace: Story = {
  args: { hrefs: undefined, hasMore: true },
  render: (args) => ({
    components: { PynLocksPage },
    setup: () => ({ args, view: ref(args.view ?? 'all') }),
    template: `<PynLocksPage v-bind="args" v-model:view="view" />`,
  }),
}
const inRepos = (repos: string[]) =>
  locksPageLocks.map((l, i) => ({ ...l, repo: repos[i % repos.length]! }))
export const LimitsPerRepository: Story = {
  args: {
    locks: inRepos(['alice/game', 'studio/castle']),
    limits: { 'alice/game': 5, 'studio/castle': 1 },
    renewable: true,
  },
}

export const YourAgentHoldsOne: Story = {
  args: {
    locks: locksPageLocks.map((l) => (l.owner === 'alice' ? { ...l, agent: 'agent-1' } : l)),
  },
}

export const TakeOver: Story = {
  args: {
    locks: locksPageLocks.map((l) => (l.owner === 'alice' ? { ...l, agent: 'agent-1' } : l)),
    takeable: true,
  },
}

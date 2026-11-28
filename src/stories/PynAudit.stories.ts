import type { Meta, StoryObj } from '@storybook/vue3'
import PynAudit from '../components/PynAudit.vue'
import { aliciaIdentity } from './person-data'

const meta: Meta<typeof PynAudit> = {
  title: 'Repository/PynAudit',
  component: PynAudit,
}
export default meta
type Story = StoryObj<typeof PynAudit>

const filter = { path: '', actor: '', action: '' }
const entries = [
  {
    id: 4,
    at: '2026-10-08T11:00:00Z',
    actor: 'alice',
    hash: 'a'.repeat(64),
    action: 'repo_updated',
    detail: 'visibility private -> public',
  },
  {
    id: 3,
    at: '2026-10-08T10:30:00Z',
    actor: 'bob',
    hash: 'a'.repeat(64),
    action: 'checkout',
    detail: 'lease 8h',
    path: 'Content/a.umap',
  },
  {
    id: 2,
    at: '2026-10-08T10:00:00Z',
    actor: 'alice',
    hash: 'a'.repeat(64),
    action: 'member_added',
    detail: 'bob as writer',
  },
  {
    id: 1,
    at: '2026-10-08T09:00:00Z',
    actor: 'alice',
    hash: 'a'.repeat(64),
    action: 'repo_created',
    detail: 'alice/game',
  },
]

export const Events: Story = { args: { entries, filter, hasMore: true } }
export const Empty: Story = {
  args: { entries: [], filter: { ...filter, actor: 'zed' } },
}

const serverEntries = [
  {
    id: 3,
    at: '2026-10-08T11:00:00Z',
    actor: 'root',
    hash: 'a'.repeat(64),
    action: 'account_disabled',
    detail: 'dave: Left the studio',
  },
  {
    id: 2,
    at: '2026-10-08T10:00:00Z',
    actor: 'root',
    hash: 'a'.repeat(64),
    action: 'account_enabled',
    detail: 'dave',
  },
  {
    id: 1,
    at: '2026-10-07T09:00:00Z',
    actor: 'root',
    hash: 'a'.repeat(64),
    action: 'account_approved',
    detail: 'bob',
  },
]
export const ServerLog: Story = {
  args: { entries: serverEntries, plain: true, hasMore: true },
}

export const WithIdentities: Story = {
  args: {
    entries: entries.map((e, i) =>
      i === 0 ? { ...e, actor_public: aliciaIdentity, actor_current: 'alicia' } : e,
    ),
    filter,
  },
}

export const WithTimes: Story = {
  args: {
    entries: [
      {
        id: 3,
        at: '2026-10-08T11:00:00Z',
        actor: 'bob',
        hash: 'a'.repeat(64),
        action: 'checkout',
        detail: 'lease 8h',
        path: 'Content/a.umap',
        times: { expires_at: '2026-10-08T19:00:00Z' },
      },
      {
        id: 2,
        at: '2026-10-08T10:00:00Z',
        actor: 'alice',
        hash: 'a'.repeat(64),
        action: 'repo_deleted',
        detail: 'alice/old-game',
        times: { purge_at: '2026-11-07T10:00:00Z', written_at: '2026-10-08T09:59:58Z' },
      },
      ...entries.slice(2),
    ],
    filter,
  },
}

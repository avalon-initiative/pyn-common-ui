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

export const LockActivity: Story = {
  args: {
    filter,
    entries: [
      {
        id: 5,
        at: '2026-11-30T09:40:00Z',
        actor: 'alice',
        action: 'branch_created',
        detail: `lighting at ${'3f9c0d5b7a1e48d2'.repeat(4)}`,
      },
      {
        id: 4,
        at: '2026-11-30T09:30:00Z',
        actor: 'root',
        action: 'force_unlock',
        detail: 'held by bob',
        path: 'levels/forest.blend',
      },
      {
        id: 3,
        at: '2026-11-30T09:20:00Z',
        actor: 'bob',
        action: 'checkin',
        detail: 'Repaint the sky',
        path: 'art/sky.png',
      },
      {
        id: 2,
        at: '2026-11-30T09:10:00Z',
        actor: 'bob',
        action: 'checkout',
        detail: 'lease 8h',
        path: 'levels/cave.blend',
      },
      {
        id: 1,
        at: '2026-11-30T09:00:00Z',
        actor: 'bob',
        action: 'release',
        detail: '',
        path: 'art/sky.png',
      },
    ],
  },
}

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

/** A long description wraps beside the person and time, which stay aligned. */
export const LongDescriptions: Story = {
  args: {
    filter,
    entries: [
      {
        ...entries[0]!,
        detail:
          'Moved every texture and level file of the harbour chapter into the new folder layout, then updated the build scripts and the lock rules to match',
      },
      {
        ...entries[1]!,
        path: 'Content/Chapters/Harbour/Environment/Props/SM_Crane_Base_Rusted_Variant_04.uasset',
      },
      entries[3]!,
    ],
  },
}

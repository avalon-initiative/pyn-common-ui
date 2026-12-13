import type {
  ActivityKind,
  Announcement,
  AttentionNotice,
  RecentActivity,
  RecentItem,
} from '../types/dashboard.types'
import type { MyLock } from '../types/lock.types'
import type { RepoInfo } from '../types/repo.types'
import type { OwnerOption } from '../types/top-bar.types'

export const now = new Date('2026-10-08T12:00:00Z')

export const owners: OwnerOption[] = [
  { name: 'alice', kind: 'user' },
  { name: 'studio', kind: 'org' },
  { name: 'modding-club', kind: 'org' },
]

const repo = (owner: string, name: string, visibility: 'public' | 'private', role: string) =>
  ({
    id: `repo-${owner}-${name}`,
    owner_id: `owner-${owner}`,
    owner,
    name,
    visibility,
    lease_hours: 8,
    created_at: '2026-10-01T09:00:00Z',
    role,
  }) satisfies RepoInfo

export const dashboardRepos: RepoInfo[] = [
  repo('alice', 'castle-quest', 'private', 'owner'),
  repo('studio', 'core-engine', 'private', 'writer'),
  repo('alice', 'notes', 'public', 'owner'),
]

const lock = (name: string, path: string, expires: string): MyLock => ({
  owner: 'alice',
  name,
  path,
  acquired_at: '2026-10-08T09:00:00Z',
  expires_at: expires,
})

export const heldLocks: MyLock[] = [
  lock('castle-quest', 'Content/Maps/Main.umap', '2026-10-08T15:42:00Z'),
  lock('castle-quest', 'Content/Art/Hero.psd', '2026-10-08T12:20:00Z'),
  lock('core-engine', 'Config/DefaultGame.ini', '2026-10-08T18:00:00Z'),
]

export const manyLocks: MyLock[] = Array.from({ length: 8 }, (_, i) =>
  lock('castle-quest', `Content/Art/Prop${i}.psd`, `2026-10-08T${14 + i}:00:00Z`),
)

export const notices: AttentionNotice[] = [
  { id: 'n1', text: 'Your repository storage is nearly full.', href: '/alice/-/usage' },
  { id: 'n2', text: 'Confirm your email address.' },
]

export const recent: RecentItem[] = [
  { label: 'alice/castle-quest', href: '/alice/castle-quest', kind: 'repository' },
  { label: 'studio', href: '/studio', kind: 'organization' },
  {
    label: 'Config/DefaultGame.ini',
    href: '/studio/core-engine/blob/Config/DefaultGame.ini',
    kind: 'file',
  },
]

const act = (
  id: number,
  owner: string,
  name: string,
  actor: string,
  kind: ActivityKind,
  action: string,
  path: string | null,
  detail: string,
  at: string,
) => ({ id, owner, name, actor, kind, action, path, detail, at }) satisfies RecentActivity

export const repoActivity: RecentActivity[] = [
  act(
    6,
    'alice',
    'castle-quest',
    'alice',
    'lock',
    'checkout',
    'Content/Maps/Main.umap',
    'locked for 8h',
    '2026-10-08T11:52:00Z',
  ),
  act(
    5,
    'studio',
    'core-engine',
    'bob',
    'push',
    'checkin',
    'Config/DefaultGame.ini',
    'r42',
    '2026-10-08T10:30:00Z',
  ),
  act(
    4,
    'alice',
    'castle-quest',
    'carol',
    'lock',
    'release',
    'Content/Art/Hero.psd',
    '',
    '2026-10-08T08:10:00Z',
  ),
  act(
    3,
    'studio',
    'core-engine',
    'bob',
    'branch',
    'branch_created',
    null,
    'feature/audio from main',
    '2026-10-07T18:00:00Z',
  ),
  act(
    2,
    'studio',
    'core-engine',
    'bob',
    'tag',
    'tag_created',
    null,
    'v1.2.0',
    '2026-10-07T17:00:00Z',
  ),
  {
    ...act(
      1,
      'alice',
      'notes',
      'alice',
      'access',
      'member_added',
      null,
      'carol added as write',
      '2026-10-07T16:00:00Z',
    ),
    acting_admin: 'root',
  },
]

export const pullActivity: RecentActivity = act(
  0,
  'studio',
  'core-engine',
  'bob',
  'pull',
  'opened pull request #12',
  null,
  'Add level two',
  '2026-10-07T15:00:00Z',
)

export const announcementBody = `Pushes and locks pause for about **twenty minutes** while the database is upgraded.

- Clones and the web pages stay readable.
- Leases held across the window are extended.

Questions go to the [status page](https://status.example.com).`

export const announcements: Announcement[] = [
  {
    id: 3,
    title: 'Scheduled maintenance on Saturday at 02:00 UTC',
    link: 'https://status.example.com/maintenance',
    created_by: 'root',
    created_at: '2026-10-08T07:00:00Z',
    excerpt: 'Pushes and locks pause for about **twenty minutes** while the database is upgraded.',
    body: null,
    expires_at: '2026-10-11T07:00:00Z',
    expired: false,
  },
  {
    id: 2,
    title: 'Lock leases now default to eight hours',
    link: null,
    created_by: 'root',
    created_at: '2026-10-07T12:00:00Z',
    excerpt: null,
    body: null,
    expires_at: null,
    expired: false,
  },
  {
    id: 1,
    title: 'Storage limits are shown on the usage page',
    link: 'https://pyn.example.com/settings/usage',
    created_by: 'ops',
    created_at: '2026-10-05T09:00:00Z',
    excerpt: 'Each owner sees what their repositories hold and how close they are to the limit.',
    body: null,
    expires_at: '2026-10-06T09:00:00Z',
    expired: true,
  },
]

/** The first announcement as read by id, with its body. */
export const announcement: Announcement = { ...announcements[0]!, body: announcementBody }

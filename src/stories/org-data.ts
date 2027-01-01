import type { OrgInfo, OrgInvitation, OrgMember, RepoPolicy } from '../types/org.types'
import type { RepoTeam, TeamInfo } from '../types/team.types'

export const orgs: OrgInfo[] = [
  { id: 'org-studio', name: 'studio', created_at: '2026-09-02T08:00:00Z', role: 'owner' },
  {
    id: 'org-modding-club',
    name: 'modding-club',
    created_at: '2026-09-20T12:30:00Z',
    role: 'member',
  },
]

export const orgMembers: OrgMember[] = [
  { user: 'alice', role: 'owner' },
  { user: 'bob', role: 'member' },
  { user: 'carol', role: 'member' },
]

export const teams: TeamInfo[] = [
  {
    id: 'team-artists',
    slug: 'artists',
    name: 'Artists',
    description: 'Texture and model work.',
    created_at: '2026-09-10T09:00:00Z',
    members: ['bob', 'carol'],
    member_roles: [
      { user: 'bob', role: 'lead' },
      { user: 'carol', role: 'member' },
    ],
    repos: [
      { repo: 'studio/game', role: 'writer' },
      { repo: 'studio/assets', role: 'maintainer' },
    ],
  },
  {
    id: 'team-qa',
    slug: 'qa',
    name: 'qa',
    description: '',
    created_at: '2026-09-12T14:30:00Z',
    members: [],
    repos: [],
  },
]

export const repoTeams: RepoTeam[] = [
  {
    team_id: 'team-artists',
    slug: 'artists',
    name: 'Artists',
    description: 'Texture and model work.',
    role: 'writer',
  },
]

export const repoPolicy: RepoPolicy = {
  member_creation: 'private',
  rules: [
    { effect: 'allow', kind: 'team', subject: 'artists', scope: 'both' },
    { effect: 'deny', kind: 'user', subject: 'carol', scope: 'public' },
    { effect: 'allow', kind: 'role', subject: 'member', scope: 'private' },
  ],
}

export const orgInvitations: OrgInvitation[] = [
  {
    org: 'studio',
    user: 'dave',
    role: 'member',
    invited_by: 'alice',
    created_at: '2026-10-20T09:00:00Z',
    expires_at: '2026-11-19T09:00:00Z',
  },
  {
    org: 'modding-club',
    user: 'dave',
    role: 'owner',
    invited_by: 'erin',
    created_at: '2026-10-25T16:30:00Z',
    expires_at: '2026-11-24T16:30:00Z',
  },
]

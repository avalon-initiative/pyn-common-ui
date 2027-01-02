import { aliceIdentity, bobIdentity, carolIdentity } from './person-data'
import type { DirectoryCard, DirectoryTeam, DirectoryTeamEntry } from '../types/directory.types'

export const directoryPeople = [aliceIdentity, bobIdentity, carolIdentity]

export const teamHref = (slug: string) => `#team-${slug}`

export const directoryTeams: DirectoryTeamEntry[] = [
  {
    slug: 'art',
    name: 'Art',
    description: 'Models, textures and animation.',
    member_count: 3,
    leads: [aliceIdentity, bobIdentity],
  },
  { slug: 'build', name: 'Build', description: '', member_count: 1, leads: [] },
]

export const directoryTeam: DirectoryTeam = {
  slug: 'art',
  name: 'Art',
  description: 'Models, textures and animation.',
  members: [
    { identity: aliceIdentity, lead: true },
    { identity: bobIdentity, lead: false },
    { identity: carolIdentity, lead: false },
  ],
}

export const directoryCard: DirectoryCard = {
  identity: aliceIdentity,
  teams: [
    { slug: 'art', name: 'Art', lead: true },
    { slug: 'build', name: 'Build', lead: false },
  ],
  contact: { email: 'alice@example.com', phone: '+1 (555) 010-0199', chat: '@alice:studio' },
}

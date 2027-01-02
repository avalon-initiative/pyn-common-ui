import type { PublicIdentity } from './profile.types'

export type DirectoryTab = 'people' | 'teams'

/** Mirrors the server's `DirectoryTeamEntry`: a team row of the directory. */
export interface DirectoryTeamEntry {
  slug: string
  name: string
  description: string
  member_count: number
  leads: PublicIdentity[]
}

/** Mirrors the server's `DirectoryTeamMember`. */
export interface DirectoryTeamMember {
  identity: PublicIdentity
  lead: boolean
}

/** Mirrors the server's `DirectoryTeam`. */
export interface DirectoryTeam {
  slug: string
  name: string
  description: string
  members: DirectoryTeamMember[]
}

/** Mirrors the server's `DirectoryCardTeam`. */
export interface DirectoryCardTeam {
  slug: string
  name: string
  lead: boolean
}

/** Mirrors the server's `ContactDetails`. */
export interface ContactDetails {
  email?: string | null
  phone?: string | null
  chat?: string | null
}

/** Mirrors the server's `DirectoryCard`. */
export interface DirectoryCard {
  identity: PublicIdentity
  teams: DirectoryCardTeam[]
  contact: ContactDetails
}

import type { MyLock } from './lock.types'
import type { TokenLevel, TokenPermission } from './token.types'

/** What an agent may do: read, read and write files and locks, chosen permissions, or everything its person can. */
export type AgentAccess = 'read' | 'write' | 'custom' | 'full'

export interface AgentRepositories {
  mode: 'selected' | 'all'
  /** `owner/name`, with `selected`. */
  repos?: string[]
}

export interface AgentInfo {
  id: string
  name: string
  access: AgentAccess
  /** The grants of `custom` access. */
  permissions?: TokenPermission[]
  repositories: AgentRepositories
  /** The locks it holds now. */
  locks: MyLock[]
  created_at: string
  expires_at?: string | null
  last_used_at?: string | null
  revoked_at?: string | null
}

/** A repository the person may give an agent, with the most they can do there. */
export interface AgentRepo {
  name: string
  you: TokenLevel
  visibility?: 'public' | 'private'
}

/** What the form emits; `permissions` is filled for `custom` access only. */
export interface AgentForm {
  name: string
  repositories: AgentRepositories
  access: AgentAccess
  permissions: TokenPermission[]
  expires_at?: string
  never?: boolean
}

/** Errors shown beside the field they belong to. */
export interface AgentFormErrors {
  name?: string
  repositories?: string
  access?: string
  expiry?: string
}

export type AgentStatus = 'active' | 'expiring' | 'expired' | 'revoked'

/** The secret of a new agent and what its setup commands fill in. */
export interface AgentCreated {
  secret: string
  server: string
  /** `owner/name`, the repository the clone command names. */
  repo?: string
}

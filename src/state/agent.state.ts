import { formatDate } from '../utils/datetime'
import { pluralize } from '../utils/plural'
import { buildPermissions, describeGrant, expiryFromDate, TOKEN_RESOURCES } from './token.state'
import type {
  AgentAccess,
  AgentCreated,
  AgentInfo,
  AgentRepo,
  AgentRepositories,
  AgentStatus,
} from '../types/agent.types'
import type { TokenLevel, TokenPermission } from '../types/token.types'

export const AGENT_ACCESS: { value: AgentAccess; label: string; help: string }[] = [
  {
    value: 'read',
    label: 'Read only',
    help: 'Reads files and history. Cannot push or take a lock.',
  },
  {
    value: 'write',
    label: 'Read and write',
    help: 'Reads, pushes and takes locks of its own.',
  },
  { value: 'custom', label: 'Custom', help: 'Choose the repository permissions one by one.' },
  {
    value: 'full',
    label: 'Full access',
    help: 'All the daily work you can do in these repositories.',
  },
]

export const AGENT_ACCESS_LABELS: Record<AgentAccess, string> = {
  read: 'Read only',
  write: 'Read and write',
  custom: 'Custom',
  full: 'Full access',
}

/** Managing people is never an agent's; administration covers the ordinary settings only. */
export const AGENT_RESOURCES = TOKEN_RESOURCES.filter(
  (r) => r.scope === 'repository' && r.resource !== 'members',
).map((r) =>
  r.resource === 'administration'
    ? {
        ...r,
        label: 'Settings',
        description:
          'Change settings and webhooks. Never delete, rename, transfer or change who can see it.',
      }
    : r,
)

/** An agent expiring within this many days is flagged. */
export const AGENT_EXPIRING_DAYS = 7

/** Resources only a repository administrator holds, whatever the level. */
const ADMIN_ONLY = new Set(['policy', 'members', 'administration', 'audit'])
const RANK: Record<TokenLevel, number> = { read: 0, write: 1, admin: 2 }
const YOU_WORDS: Record<TokenLevel, string> = {
  read: 'read only',
  write: 'read and write',
  admin: 'admin',
}

/** The most an access choice asks for in a repository. */
export function requestedLevel(access: AgentAccess, permissions: TokenPermission[]): TokenLevel {
  if (access === 'full') return 'admin'
  if (access === 'write') return 'write'
  if (access === 'custom')
    return permissions.reduce<TokenLevel>((m, p) => {
      const need = ADMIN_ONLY.has(p.resource) ? 'admin' : p.level
      return RANK[need] > RANK[m] ? need : m
    }, 'read')
  return 'read'
}

/** "read only for you in acme/site" for each chosen repository where the person holds less than asked. */
export function ceilingNotes(
  repos: AgentRepo[],
  chosen: string[],
  level: TokenLevel,
): Record<string, string> {
  const notes: Record<string, string> = {}
  for (const name of chosen) {
    const you = repos.find((r) => r.name === name)?.you
    if (you && RANK[you] < RANK[level]) notes[name] = `${YOU_WORDS[you]} for you in ${name}`
  }
  return notes
}

export function agentStatus(
  a: Pick<AgentInfo, 'expires_at' | 'revoked_at'>,
  now: Date,
): AgentStatus {
  if (a.revoked_at) return 'revoked'
  if (!a.expires_at) return 'active'
  const left = new Date(a.expires_at).getTime() - now.getTime()
  if (left <= 0) return 'expired'
  return left < AGENT_EXPIRING_DAYS * 86_400_000 ? 'expiring' : 'active'
}

export const AGENT_STATUS_LABELS: Record<AgentStatus, string> = {
  active: 'Active',
  expiring: 'Expiring soon',
  expired: 'Expired',
  revoked: 'Revoked',
}

export function describeAgentRepos(r: AgentRepositories): string {
  if (r.mode === 'all') return 'All repositories, including future ones'
  const n = r.repos?.length ?? 0
  return n ? r.repos!.join(', ') : 'No repositories'
}

/** The quick choices fill these permissions. */
export const AGENT_PRESET_RESOURCES = ['contents', 'locks']

/** The levels a read or write quick choice sets. */
export function presetLevels(level: TokenLevel): Record<string, TokenLevel | ''> {
  return Object.fromEntries(
    AGENT_RESOURCES.map((r) => [
      r.resource,
      AGENT_PRESET_RESOURCES.includes(r.resource) ? level : '',
    ]),
  )
}

/** The preset a custom grant list amounts to: contents and locks at read, or at write; metadata may add read. */
function presetOf(perms: TokenPermission[]): AgentAccess | undefined {
  if (perms.some((p) => p.resource === 'metadata' && p.level !== 'read')) return undefined
  const rest = perms.filter((p) => p.resource !== 'metadata')
  const levels = new Map(rest.map((p) => [p.resource, p.level]))
  if (rest.length !== 2 || levels.size !== 2) return undefined
  for (const level of ['read', 'write'] as const)
    if (AGENT_PRESET_RESOURCES.every((r) => levels.get(r) === level)) return level
  return undefined
}

export function describeAgentAccess(a: Pick<AgentInfo, 'access' | 'permissions'>): string {
  const preset = a.access === 'custom' && a.permissions ? presetOf(a.permissions) : undefined
  const label = AGENT_ACCESS_LABELS[preset ?? a.access]
  const grants = a.permissions?.filter((p) => p.resource !== 'metadata').map(describeGrant)
  return !preset && a.access === 'custom' && grants?.length
    ? `${label}: ${grants.join(', ')}`
    : label
}

export function describeAgentLocks(n: number): string {
  return n === 0 ? 'No locks' : pluralize(n, 'lock') + ' held'
}

export function describeAgentUse(a: Pick<AgentInfo, 'last_used_at'>): string {
  return a.last_used_at ? formatDate(a.last_used_at) : 'Never used'
}

export function describeAgentExpiry(
  a: Pick<AgentInfo, 'expires_at' | 'revoked_at'>,
  now: Date,
): string {
  if (a.revoked_at) return `Revoked ${formatDate(a.revoked_at)}`
  if (!a.expires_at) return 'Never expires'
  return `${agentStatus(a, now) === 'expired' ? 'Expired' : 'Expires'} ${formatDate(a.expires_at)}`
}

function joinNames(names: string[]): string {
  if (names.length < 3) return names.join(' and ')
  return `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`
}

/** One sentence on what the agent will be able to do, shown before creating it. */
export function agentSummary(f: {
  name: string
  access: AgentAccess
  repositories: AgentRepositories
  permissions: TokenPermission[]
  expiresAt: string | null
}): string {
  const name = f.name.trim() || 'The agent'
  const where =
    f.repositories.mode === 'all'
      ? 'all your repositories, including future ones'
      : joinNames(f.repositories.repos ?? []) || 'the repositories you choose'
  const grants = f.permissions.filter((p) => p.resource !== 'metadata').map(describeGrant)
  const what =
    f.access === 'read'
      ? `can read ${where}`
      : f.access === 'write'
        ? `can read and write ${where}`
        : f.access === 'full'
          ? `can do all the daily work you can do in ${where}`
          : `can use ${grants.length ? grants.join(', ') : 'the permissions you choose'} in ${where}`
  const until = f.expiresAt ? ` until ${formatDate(f.expiresAt)}` : ' with no expiry'
  return `${name} ${what}${until}.`
}

/** Why the form cannot be submitted yet, by field; empty when it can. */
export function agentFormProblems(f: {
  name: string
  mode: AgentRepositories['mode']
  repos: string[]
  access: AgentAccess
  permissions: TokenPermission[]
  expiry: string
  customDate: string
  now: Date
}): { name?: string; repositories?: string; access?: string; expiry?: string } {
  const out: { name?: string; repositories?: string; access?: string; expiry?: string } = {}
  if (!f.name.trim()) out.name = 'Give the agent a name.'
  if (f.mode === 'selected' && !f.repos.length) out.repositories = 'Choose at least one repository.'
  if (f.access === 'custom' && !f.permissions.length) out.access = 'Choose at least one permission.'
  if (f.expiry === 'custom') {
    const at = expiryFromDate(f.customDate)
    if (!at) out.expiry = 'Pick an expiration date.'
    else if (new Date(at) <= f.now) out.expiry = 'The expiration date must be in the future.'
  }
  return out
}

/** Chosen custom levels as permissions, with metadata read added. */
export const customPermissions = (levels: Record<string, TokenLevel | ''>) =>
  buildPermissions(levels, 'account', 'selected')

/** Commands that set an agent up in its own clone, with the server and repository filled in. */
export function agentSetupLines(c: AgentCreated): string[] {
  return [
    '# Run in a clone of its own: two agents in one folder can overwrite each other',
    '# Paste the token where <token> stands, or put it in the secret settings of the agent',
    '# instead of typing it here, so it stays out of your shell history',
    `export PYN_SERVER=${c.server}`,
    'export PYN_TOKEN=<token>',
    `pyn clone ${c.repo ?? '<owner>/<repository>'}`,
  ]
}

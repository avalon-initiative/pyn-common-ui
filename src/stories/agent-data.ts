import type { AgentCreated, AgentInfo, AgentRepo } from '../types/agent.types'

export const agentNow = new Date('2026-12-14T12:00:00Z')

export const agentRepos: AgentRepo[] = [
  { name: 'alice/game', you: 'admin' },
  { name: 'alice/site', you: 'admin' },
  { name: 'acme/tools', you: 'write' },
  { name: 'acme/site', you: 'read' },
]

const heldLock = (path: string, repo = 'game', agent = 'agent-1') => ({
  owner: 'alice',
  name: repo,
  path,
  acquired_at: '2026-12-14T09:00:00Z',
  expires_at: '2026-12-14T21:00:00Z',
  agent,
})

export const agentList: AgentInfo[] = [
  {
    id: 'agent-aaaa',
    name: 'agent-1',
    access: 'write',
    repositories: { mode: 'selected', repos: ['alice/game', 'alice/site'] },
    locks: [heldLock('Content/World/Dungeon.umap'), heldLock('db/schema.sql')],
    created_at: '2026-12-01T09:00:00Z',
    expires_at: '2027-01-13T09:00:00Z',
    last_used_at: '2026-12-14T11:30:00Z',
  },
  {
    id: 'agent-bbbb',
    name: 'agent-2',
    access: 'read',
    repositories: { mode: 'all' },
    locks: [],
    created_at: '2026-12-02T09:00:00Z',
    expires_at: '2026-12-18T09:00:00Z',
    last_used_at: null,
  },
  {
    id: 'agent-cccc',
    name: 'agent-3',
    access: 'custom',
    permissions: [
      { resource: 'metadata', level: 'read' },
      { resource: 'contents', level: 'write' },
      { resource: 'locks', level: 'admin' },
    ],
    repositories: { mode: 'selected', repos: ['acme/tools'] },
    locks: [heldLock('tools/build.toml', 'tools', 'agent-3')],
    created_at: '2026-11-01T09:00:00Z',
    expires_at: '2026-12-10T09:00:00Z',
    last_used_at: '2026-12-09T11:30:00Z',
  },
  {
    id: 'agent-dddd',
    name: 'agent-4',
    access: 'full',
    repositories: { mode: 'all' },
    locks: [],
    created_at: '2026-11-01T09:00:00Z',
    expires_at: null,
    revoked_at: '2026-12-05T09:00:00Z',
    last_used_at: '2026-12-04T11:30:00Z',
  },
]

export const agentCreated: AgentCreated = {
  secret: 'pyn_agent_8c1f4e7a92b0d356',
  server: 'https://pyn.example.com',
  repo: 'alice/game',
}

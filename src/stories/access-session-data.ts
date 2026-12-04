import type { AccessSessionInfo, ActiveAccessSession } from '../types/access-session.types'

export const accessSessions: AccessSessionInfo[] = [
  {
    id: 's3',
    admin: 'root',
    user: 'alice',
    reason: 'support_request',
    notes: 'Ticket 4412: cannot see her repository.',
    started_at: '2026-11-20T09:00:00Z',
    expires_at: '2026-11-20T10:00:00Z',
    ended_at: null,
    state: 'active',
    reached: [
      {
        method: 'GET',
        route: '/v1/repos/{owner}/{name}/files',
        target: 'alice/game',
        refused: false,
        count: 4,
        first_at: '2026-11-20T09:02:00Z',
        last_at: '2026-11-20T09:05:00Z',
      },
      {
        method: 'DELETE',
        route: '/v1/repos/{owner}/{name}',
        target: 'alice/game',
        refused: true,
        count: 1,
        first_at: '2026-11-20T09:06:00Z',
        last_at: '2026-11-20T09:06:00Z',
      },
    ],
  },
  {
    id: 's2',
    admin: 'root',
    user: 'alice',
    reason: 'other',
    notes: 'Checking a reported leak.',
    started_at: '2026-11-10T14:00:00Z',
    expires_at: '2026-11-10T15:00:00Z',
    ended_at: '2026-11-10T14:20:00Z',
    state: 'ended',
    reached: [],
  },
  {
    id: 's1',
    admin: 'mod',
    user: 'alice',
    reason: 'abuse_report',
    notes: null,
    started_at: '2026-10-01T08:00:00Z',
    expires_at: '2026-10-01T09:00:00Z',
    ended_at: '2026-10-01T09:00:00Z',
    state: 'expired',
    reached: [],
  },
]

export const activeAccessSession: ActiveAccessSession = {
  id: 's3',
  admin: 'root',
  reason: 'support_request',
  notes: 'Ticket 4412: cannot see her repository.',
  started_at: '2026-11-20T09:00:00Z',
  expires_at: '2026-11-20T10:00:00Z',
}

import type { WebSession } from '../types/session.types'

export const currentSession: WebSession = {
  id: '9f2c1a7b4d0e',
  created_at: '2026-12-01T09:12:00Z',
  last_used_at: '2026-12-04T08:30:00Z',
  expires_at: '2026-12-31T09:12:00Z',
  current: true,
}

export const sessionList: WebSession[] = [
  currentSession,
  {
    id: '5b8e0c3d2a91',
    created_at: '2026-11-18T17:40:00Z',
    last_used_at: '2026-11-29T22:05:00Z',
    expires_at: '2027-02-16T17:40:00Z',
    current: false,
  },
  {
    id: '1d4a6f9e7c25',
    created_at: '2026-11-10T07:03:00Z',
    last_used_at: '2026-11-27T12:48:00Z',
    expires_at: '2026-12-10T07:03:00Z',
    current: false,
  },
]

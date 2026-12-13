import type { LockInfo, LockState } from '../types/lock.types'

/** A lease with less than this left is shown as expiring. */
export const EXPIRING_SOON_MS = 30 * 60 * 1000

/** "3h 42m", "12m", "<1m", or "expired"; empty without a time. */
export function formatLease(expiresAt: string | null | undefined, now: Date): string {
  if (!expiresAt) return ''
  const ms = new Date(expiresAt).getTime() - now.getTime()
  if (ms <= 0) return 'expired'
  const minutes = Math.floor(ms / 60_000)
  if (minutes < 1) return '<1m'
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return h > 0 ? `${h}h ${m}m` : `${m}m`
}

/** Soonest expiry first; locks without a time go last. */
export function byExpiry(
  a: { expires_at?: string | null },
  b: { expires_at?: string | null },
): number {
  if (!a.expires_at || !b.expires_at) return (a.expires_at ? 0 : 1) - (b.expires_at ? 0 : 1)
  return a.expires_at.localeCompare(b.expires_at)
}

/** Newest lock first; locks without a time go last. */
export function byAcquired(
  a: { acquired_at?: string | null },
  b: { acquired_at?: string | null },
): number {
  if (!a.acquired_at || !b.acquired_at) return (a.acquired_at ? 0 : 1) - (b.acquired_at ? 0 : 1)
  return b.acquired_at.localeCompare(a.acquired_at)
}

/** What a viewer should see for a file's lock. An expired lock counts as no lock; one without a time stays held. */
export function lockState(
  lock: LockInfo | null | undefined,
  me: string | undefined,
  now: Date,
): LockState {
  if (!lock) return 'available'
  const left = lock.expires_at ? new Date(lock.expires_at).getTime() - now.getTime() : Infinity
  if (left <= 0) return 'available'
  if (me && lock.owner === me) return 'mine'
  return left < EXPIRING_SOON_MS ? 'expiring' : 'locked'
}

/** "You", or "You (agent-1)" for a lock an agent of the viewer took. */
export function youLabel(agent: string | null | undefined, you: string): string {
  return agent ? `${you} (${agent})` : you
}

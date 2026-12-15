import type { LimitKey } from '../types/owner-admin.types'
import type { Limits } from '../types/usage.types'

export const FREEZE_REASON_MAX = 512

/** The limits an owner of this kind has; members only for an organization and owned organizations only for a user. */
export function limitKeys(kind: 'user' | 'org'): LimitKey[] {
  return kind === 'org'
    ? ['repositories', 'members', 'storage_bytes']
    : ['repositories', 'owned_orgs', 'storage_bytes']
}

/** Whether a limit is the owner's own or follows the server default. */
export function limitSource(own: Limits, key: LimitKey): 'own' | 'default' {
  return (own[key] ?? null) === null ? 'default' : 'own'
}

/** Bytes of a reason, which is how the server counts it. */
export function reasonBytes(reason: string): number {
  return new TextEncoder().encode(reason.trim()).length
}

/** Null when the reason is acceptable. */
export function freezeReasonProblem(reason: string): 'empty' | 'long' | null {
  const bytes = reasonBytes(reason)
  if (bytes === 0) return 'empty'
  return bytes > FREEZE_REASON_MAX ? 'long' : null
}

/** A whole, non-negative, safe count, or null. */
export function parseCount(value: string | number): number | null {
  const text = String(value).trim()
  if (!/^\d+$/.test(text)) return null
  const n = Number(text)
  return Number.isSafeInteger(n) ? n : null
}

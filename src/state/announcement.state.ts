import { formatDateTime } from '../utils/datetime'

export const ANNOUNCEMENT_TITLE_MAX = 200
/** In bytes, as the server counts it. */
export const ANNOUNCEMENT_LINK_MAX = 200

// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u001f\u007f]/

/** Why a title is refused, or null; the server trims it first. */
export function announcementTitleProblem(title: string): string | null {
  const t = title.trim()
  if (!t) return 'Enter a title.'
  if ([...t].length > ANNOUNCEMENT_TITLE_MAX)
    return `Use at most ${ANNOUNCEMENT_TITLE_MAX} characters.`
  if (CONTROL.test(t)) return 'Remove line breaks and control characters.'
  return null
}

/** Why a link is refused, or null; blank is no link. */
export function announcementLinkProblem(link: string): string | null {
  const l = link.trim()
  if (!l) return null
  if (new TextEncoder().encode(l).length > ANNOUNCEMENT_LINK_MAX)
    return `Use at most ${ANNOUNCEMENT_LINK_MAX} bytes.`
  const scheme = URL.canParse(l) ? new URL(l).protocol : ''
  return scheme === 'http:' || scheme === 'https:' ? null : 'Use an http:// or https:// address.'
}

/** In bytes, as the server counts it. */
export const ANNOUNCEMENT_BODY_MAX = 65536
export const ANNOUNCEMENT_EXPIRY_MAX_HOURS = 8760
/** What the server applies when `expires_in_hours` is left out. */
export const ANNOUNCEMENT_EXPIRY_DEFAULT_HOURS = 168

export type ExpiryUnit = 'hours' | 'days'

// eslint-disable-next-line no-control-regex
const BODY_CONTROL = /[\u0000-\u0008\u000b-\u001f\u007f]/

/** Why a body is refused, or null; blank is no body. */
export function announcementBodyProblem(body: string): string | null {
  if (new TextEncoder().encode(body).length > ANNOUNCEMENT_BODY_MAX)
    return `Use at most ${ANNOUNCEMENT_BODY_MAX} bytes.`
  if (BODY_CONTROL.test(body)) return 'Remove control characters other than line breaks and tabs.'
  return null
}

/** Hours for an amount in a unit, or null when it is not a whole number in range. */
export function expiryHours(amount: number | string, unit: ExpiryUnit): number | null {
  const n = typeof amount === 'number' ? amount : Number(String(amount).trim() || NaN)
  if (!Number.isInteger(n) || n < 1) return null
  const hours = unit === 'days' ? n * 24 : n
  return hours <= ANNOUNCEMENT_EXPIRY_MAX_HOURS ? hours : null
}

/** Why an expiry is refused, or null. */
export function announcementExpiryProblem(
  amount: number | string,
  unit: ExpiryUnit,
): string | null {
  if (expiryHours(amount, unit) !== null) return null
  return unit === 'days'
    ? `Enter a whole number of days from 1 to ${ANNOUNCEMENT_EXPIRY_MAX_HOURS / 24}.`
    : `Enter a whole number of hours from 1 to ${ANNOUNCEMENT_EXPIRY_MAX_HOURS}.`
}

/** The amount and unit a form shows for a number of hours: days when it divides evenly. */
export function expiryFields(hours: number): { amount: number; unit: ExpiryUnit } {
  return hours % 24 === 0 ? { amount: hours / 24, unit: 'days' } : { amount: hours, unit: 'hours' }
}

/** Whole hours left before `expiresAt`, at least 1 and at most the maximum. */
export function hoursLeft(expiresAt: string, now: Date): number {
  const h = Math.ceil((new Date(expiresAt).getTime() - now.getTime()) / 3_600_000)
  return Math.min(Math.max(h, 1), ANNOUNCEMENT_EXPIRY_MAX_HOURS)
}

/** "Expired …", "Expires …" or "Never expires"; empty when the server sent no expiry field. */
export function expiryText(a: { expires_at?: string | null; expired?: boolean }): string {
  if (a.expires_at === undefined && !a.expired) return ''
  if (a.expired) return a.expires_at ? `Expired ${formatDateTime(a.expires_at)}` : 'Expired'
  return a.expires_at ? `Expires ${formatDateTime(a.expires_at)}` : 'Never expires'
}

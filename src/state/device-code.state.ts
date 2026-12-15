import { translate } from './i18n.state'
import type { Translate } from '../types/i18n.types'

/** Letters a device user code is drawn from: consonants without Y. */
export const DEVICE_CODE_ALPHABET = 'BCDFGHJKLMNPQRSTVWXZ'
export const DEVICE_CODE_LENGTH = 8

/** Upper-cases, drops anything but letters and digits, caps the length and adds the dash. */
export function normalizeDeviceCode(input: string): string {
  const chars = input
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, DEVICE_CODE_LENGTH)
  return chars.length > 4 ? `${chars.slice(0, 4)}-${chars.slice(4)}` : chars
}

/** Characters typed that no device code contains, in order and without repeats. */
export function deviceCodeStrays(code: string): string[] {
  const strays = [...code.replace('-', '')].filter((c) => !DEVICE_CODE_ALPHABET.includes(c))
  return [...new Set(strays)]
}

/** A complete `XXXX-XXXX` code from the alphabet. */
export function isDeviceCode(code: string): boolean {
  return new RegExp(`^[${DEVICE_CODE_ALPHABET}]{4}-[${DEVICE_CODE_ALPHABET}]{4}$`).test(code)
}

/** "in 9 minutes", "in less than a minute", or null once `iso` has passed. */
export function formatExpiresIn(iso: string, now: Date, t: Translate = translate): string | null {
  const ms = new Date(iso).getTime() - now.getTime()
  if (ms <= 0) return null
  if (ms < 60_000) return t('deviceApproval.expires.lessThanMinute')
  const minutes = Math.floor(ms / 60_000)
  if (minutes < 60) return t('deviceApproval.expires.minutes', minutes)
  const hours = Math.floor(minutes / 60)
  return t('deviceApproval.expires.hours', hours)
}

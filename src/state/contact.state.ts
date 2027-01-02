import { isWebLink } from './profile.state'
import type { ContactDetails } from '../types/directory.types'

export const CONTACT_LIMITS = { email: 254, phone: 32, chat: 64 } as const

// The server's rule: nothing before the @ that a mailto: link reads as syntax.
const EMAIL = /^[^\s@?&%#]+@[\p{L}\p{N}.-]+$/u

export const isContactEmail = (value: string) => EMAIL.test(value)

/** A `mailto:` address with both parts encoded, or undefined when the value is not an address. */
export function mailtoHref(email: string): string | undefined {
  if (!isContactEmail(email)) return undefined
  const [local, domain] = email.split('@') as [string, string]
  return `mailto:${encodeURIComponent(local)}@${encodeURIComponent(domain)}`
}

/** A `tel:` link for a plain number; extensions, words and "(0)" stay text rather than dial wrong. */
export function telHref(phone: string): string | undefined {
  if (!/^\+?[0-9 ().-]+$/.test(phone)) return undefined
  if (phone.startsWith('+') && phone.includes('(0)')) return undefined
  const dial = phone.replace(/[^0-9+]/g, '')
  return dial.replace('+', '').length < 3 ? undefined : `tel:${dial}`
}

/** A chat value links only when it is itself an http(s) address. */
export function chatHref(chat: string): string | undefined {
  if (!isWebLink(chat)) return undefined
  try {
    return new URL(chat).href
  } catch {
    return undefined
  }
}

/** The form's values as the server takes them: trimmed, blank as null. */
export function cleanContact(c: ContactDetails): Required<ContactDetails> {
  const clean = (v: string | null | undefined) => v?.trim() || null
  return { email: clean(c.email), phone: clean(c.phone), chat: clean(c.chat) }
}

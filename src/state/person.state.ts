import type { InjectionKey } from 'vue'
import type { PublicIdentity } from '../types/profile.types'

export interface PersonLabel {
  /** Nothing beyond the written name to show. */
  plain: boolean
  account: string
  display: string
  /** The written name, only when the account was renamed. */
  written: string
}

export function personLabel(
  name: string,
  current?: string | null,
  identity?: PublicIdentity | null,
): PersonLabel {
  const account = current || identity?.user || name
  const display = identity?.display_name?.trim() ?? ''
  const written = account !== name ? name : ''
  return { plain: !display && !written && !identity, account, display, written }
}

/** The profile address of an account name; return undefined for a name that has none. */
export type PersonHref = (user: string) => string | undefined

/** Provide once at the app root, e.g. `app.provide(personHrefKey, (user) => `/${encodeURIComponent(user)}`)`; without it names stay plain text. */
export const personHrefKey: InjectionKey<PersonHref> = Symbol('pyn-person-href')

const ACCOUNT_NAME = /^[a-z0-9][a-z0-9_-]{1,38}$/

/** Whether a string can be an account name; commit authors and other written names are free text and often cannot. */
export const isAccountName = (name: string) => ACCOUNT_NAME.test(name)

/**
 * The profile link of a person. `href` wins (null forces none). Otherwise the provided builder gets the current
 * account name, only when it is a valid one and the name is known to be a current account: an `identity` is present
 * or the caller says `account`. A written name alone may be free text, or a freed name now held by someone else.
 */
export function personHref(
  label: PersonLabel,
  options: {
    current?: string | null
    href?: string | null
    identity?: PublicIdentity | null
    account?: boolean
  },
  build: PersonHref | undefined,
): string | undefined {
  if (options.href !== undefined) return options.href ?? undefined
  if (options.current === null || !build) return undefined
  if (!options.identity && !options.account) return undefined
  if (!isAccountName(label.account)) return undefined
  return build(label.account) || undefined
}

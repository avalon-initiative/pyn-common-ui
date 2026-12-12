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

/** Provide once at the app root, e.g. `app.provide(personHrefKey, (user) => `/${user}`)`; without it names stay plain text. */
export const personHrefKey: InjectionKey<PersonHref> = Symbol('pyn-person-href')

/** The profile link of a person: `href` wins (null forces none), else the provided builder for the current account name; a known-gone account (`current` null) has none. */
export function personHref(
  label: PersonLabel,
  current: string | null | undefined,
  href: string | null | undefined,
  build: PersonHref | undefined,
): string | undefined {
  if (href !== undefined) return href ?? undefined
  if (current === null) return undefined
  return build?.(label.account) || undefined
}

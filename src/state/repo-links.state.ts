import type { RepoLink } from '../types/repo.types'

export const MAX_REPO_LINKS = 2
export const MAX_LINK_NAME = 40
export const MAX_LINK_URL_BYTES = 200

// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u001f\u007f-\u009f]/

/** The server's rule for a trimmed, non-blank link name. */
export function linkNameError(name: string): string | null {
  const n = name.trim()
  if (!n) return 'Enter a name.'
  if ([...n].length > MAX_LINK_NAME) return `At most ${MAX_LINK_NAME} characters.`
  if (CONTROL.test(n)) return 'Do not use control characters.'
  return null
}

/** The server's rule for a trimmed, non-blank link URL: http(s), printable ASCII, no credentials. */
export function linkUrlError(url: string): string | null {
  const u = url.trim()
  if (!u) return 'Enter a URL.'
  if (new TextEncoder().encode(u).length > MAX_LINK_URL_BYTES)
    return `At most ${MAX_LINK_URL_BYTES} bytes.`
  if (/[^\x21-\x7e]|\\/.test(u)) return 'Use an address without spaces, backslashes or non-ASCII.'
  const parsed = URL.canParse(u) ? new URL(u) : null
  if (!parsed || (parsed.protocol !== 'http:' && parsed.protocol !== 'https:'))
    return 'Use an http:// or https:// address.'
  if (parsed.username || parsed.password) return 'Leave out the user name and password.'
  return null
}

export interface LinkErrors {
  name?: string
  url?: string
}

/** Trims entries and drops ones blank in both fields; `errors` follows the input order. */
export function checkLinks(entries: RepoLink[]): {
  links: RepoLink[]
  errors: LinkErrors[]
  error?: string
  ok: boolean
} {
  const links: RepoLink[] = []
  const errors = entries.map((e) => {
    const name = e.name.trim()
    const url = e.url.trim()
    if (!name && !url) return {}
    const err: LinkErrors = {}
    const n = linkNameError(name)
    const u = linkUrlError(url)
    if (n) err.name = n
    if (u) err.url = u
    if (!n && !u) links.push({ name, url })
    return err
  })
  const error = links.length > MAX_REPO_LINKS ? `At most ${MAX_REPO_LINKS} links.` : undefined
  const ok = !error && errors.every((e) => !e.name && !e.url)
  return { links, errors, error, ok }
}

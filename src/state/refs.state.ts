import { inject, type InjectionKey } from 'vue'

/** A written reference: `!12` is a pull request, `#12` an issue; `owner` and `name` are absent when unknown, so fall back to the current repository. */
export interface NumberRef {
  kind: 'issue' | 'pull'
  number: number
  owner?: string
  name?: string
}

/** The address of a reference; return undefined to leave it as text. */
export type RefHref = (ref: NumberRef) => string | undefined

/** Provide once at the app root, e.g. `app.provide(refHrefKey, (ref) => ...)`; without it references stay plain text. */
export const refHrefKey: InjectionKey<RefHref> = Symbol('pyn-ref-href')

export const useRefHref = () => inject(refHrefKey, undefined)

export interface RefPart {
  text: string
  href?: string
}

const REF =
  /(?<![\p{L}\p{N}_#!&/.-])(?:([a-z0-9][a-z0-9_-]*)\/((?!\.{1,2}[#!])[\w.-]+))?([#!])([1-9]\d{0,8})(?![\p{L}\p{N}_]|\.\d)/gu
// Older merge commits name their pull request with `#`.
const MERGE = 'Merge pull request '

/** Splits text at the references `build` has an address for; `repo` is the repository an unqualified one belongs to. */
export function splitRefs(
  text: string,
  build: RefHref | undefined,
  repo?: { owner: string; name: string } | null,
): RefPart[] {
  const parts: RefPart[] = []
  let from = 0
  if (build) {
    for (const m of text.matchAll(REF)) {
      const [raw, owner, name, sigil, digits] = m
      const merge = sigil === '#' && !owner && text.slice(0, m.index).endsWith(MERGE)
      const href = build({
        kind: sigil === '!' || merge ? 'pull' : 'issue',
        number: Number(digits),
        ...(owner ? { owner, name } : repo),
      })
      if (!href) continue
      if (m.index > from) parts.push({ text: text.slice(from, m.index) })
      parts.push({ text: raw, href })
      from = m.index + raw.length
    }
  }
  if (from < text.length) parts.push({ text: text.slice(from) })
  return parts
}

/** Activity and audit details of pull requests are written by the server with `#`. */
export const pullNumbered = (action: string, detail: string): string =>
  action.startsWith('pull_') ? detail.replace(/^#(?=\d)/, '!') : detail

import type { FilterKey, FilterSuggestion, FilterValue } from '../types/filter-bar.types'

export interface FilterToken {
  text: string
  start: number
  end: number
}

export function filterTokens(query: string): FilterToken[] {
  return [...query.matchAll(/(?:[^\s"]|"[^"]*"?)+/g)].map((m) => ({
    text: m[0],
    start: m.index,
    end: m.index + m[0].length,
  }))
}

function splitToken(text: string) {
  const negation = text.startsWith('-') ? '-' : ''
  const body = text.slice(negation.length)
  const colon = body.indexOf(':')
  return {
    negation,
    key: (colon < 0 ? body : body.slice(0, colon)).toLowerCase(),
    value: colon < 0 ? null : body.slice(colon + 1),
  }
}

/** The query cut into plain text and the chosen values of known keys, for highlighting. */
export function filterSegments(query: string, keys: FilterKey[]) {
  const known = new Set(['no', ...keys.map((k) => k.key.toLowerCase())])
  const out: { text: string; chosen: boolean }[] = []
  let done = 0
  for (const token of filterTokens(query)) {
    const { key, value } = splitToken(token.text)
    if (!value || !known.has(key)) continue
    const from = token.end - value.length
    out.push({ text: query.slice(done, from), chosen: false }, { text: value, chosen: true })
    done = token.end
  }
  out.push({ text: query.slice(done), chosen: false })
  return out.filter((s) => s.text)
}

/** The token the caret ends, with its key when it is a known `key:`. */
export function filterContext(query: string, caret: number, keys: FilterKey[]) {
  const token = filterTokens(query).find((t) => t.end === caret)
  if (!token) return null
  const parts = splitToken(token.text)
  const key = parts.value === null ? undefined : keys.find((k) => k.key.toLowerCase() === parts.key)
  return { token, ...parts, known: key }
}

// Values typed so far: commas inside quotes do not separate.
function splitValues(text: string): string[] {
  const parts = ['']
  let quoted = false
  for (const char of text) {
    if (char === '"') quoted = !quoted
    else if (char === ',' && !quoted) parts.push('')
    else parts[parts.length - 1] += char
  }
  return parts
}

/** Whether the caret ends a `key:` or a comma with no value typed after it. */
export function awaitsValue(query: string, caret: number, keys: FilterKey[]) {
  const value = filterContext(query, caret, keys)?.value
  return typeof value === 'string' && !splitValues(value).pop()
}

// Exact matches first, then prefixes, then the rest.
function rank(value: string, typed: string) {
  if (value === typed) return 0
  return value.startsWith(typed) ? 1 : 2
}

const quote = (value: string) => (/[\s,]/.test(value) ? `"${value}"` : value)

export function filterSuggestions(
  query: string,
  caret: number,
  keys: FilterKey[],
  values: Record<string, FilterValue[]>,
): FilterSuggestion[] {
  const context = filterContext(query, caret, keys)
  if (!context) return []
  const { negation, key, value, known } = context

  if (value === null) {
    if (!key) return []
    return keys
      .filter((k) => k.key.toLowerCase().startsWith(key) || k.label.toLowerCase().startsWith(key))
      .map((k) => ({ kind: 'key', insert: `${negation}${k.key}:`, more: true, label: k.label }))
  }

  const chosen = splitValues(value)
  const typed = chosen.pop()!.toLowerCase()
  const taken = new Set(chosen.map((v) => v.toLowerCase()))
  const prefix = chosen.map((v) => `${quote(v)},`).join('')
  const out: FilterSuggestion[] = []

  let list: FilterValue[]
  if (known) {
    if (!typed && !chosen.length && !negation) {
      const { label } = known
      if (known.no) out.push({ kind: 'none', insert: `no:${known.key}`, more: false, label })
      if (known.has) out.push({ kind: 'has', insert: `-no:${known.key}`, more: false, label })
      out.push({ kind: 'exclude', insert: `-${known.key}:`, more: true, label })
    }
    list = values[known.key] ?? []
  } else if (key === 'no') {
    list = keys.filter((k) => k.no).map((k) => ({ value: k.key, description: k.label }))
  } else {
    return []
  }

  const head = `${negation}${known?.key ?? key}:${prefix}`
  const matches = list
    .map((option) => ({ option, lower: option.value.toLowerCase() }))
    .filter(({ lower }) => lower.includes(typed) && !taken.has(lower))
    .sort((a, b) => rank(a.lower, typed) - rank(b.lower, typed))
  for (const { option } of matches) {
    out.push({
      kind: 'value',
      insert: head + quote(option.value),
      more: false,
      label: option.value,
      description: option.description,
      color: option.color,
    })
  }
  return out
}

/** Replaces the token ending at the caret; a finished token is followed by a space. */
export function applyFilterSuggestion(query: string, caret: number, choice: FilterSuggestion) {
  const start = filterTokens(query).find((t) => t.end === caret)?.start ?? caret
  const rest = query.slice(caret)
  const space = choice.more || /^\s/.test(rest) ? '' : ' '
  const head = query.slice(0, start) + choice.insert + space
  return { query: head + rest, caret: head.length + (!choice.more && !space ? 1 : 0) }
}

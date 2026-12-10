const MAX_BYTES = 200
const BAD_CHARS = /[\p{Cc}\p{White_Space}~^:?*[\\]/u

const clash = (a: string, b: string) => a.startsWith(`${b}/`) || b.startsWith(`${a}/`)

/** Why `name` breaks the server's ref rules (branches and tags), or ''. */
function ruleProblem(name: string): string {
  const parts = name.split('/')
  if (new TextEncoder().encode(name).length > MAX_BYTES) return `At most ${MAX_BYTES} bytes.`
  if (BAD_CHARS.test(name)) return 'Spaces and ~ ^ : ? * [ \\ are not allowed.'
  if (['..', '//', '@{'].some((s) => name.includes(s))) return '".." "//" and "@{" are not allowed.'
  if (/^[-/]/.test(name)) return 'A name cannot start with "-" or "/".'
  if (/[./]$/.test(name)) return 'A name cannot end with "." or "/".'
  if (name === '@' || name === 'HEAD') return `"${name}" is reserved.`
  if (parts.some((p) => p.startsWith('.') || p.endsWith('.lock')))
    return 'No part may start with "." or end with ".lock".'
  return ''
}

/** Why `name` cannot be a new ref beside `existing`, or ''. */
export function refNameProblem(kind: 'branch' | 'tag', name: string, existing: string[]): string {
  if (!name) return ''
  const broken = ruleProblem(name)
  if (broken) return broken
  if (existing.includes(name)) return `A ${kind} with this name already exists.`
  const other = existing.find((e) => clash(e, name))
  return other ? `Clashes with the ${kind} "${other}": one cannot be a folder of the other.` : ''
}

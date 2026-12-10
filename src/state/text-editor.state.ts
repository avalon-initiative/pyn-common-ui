/** The indent a file uses: tabs, else its smallest run of leading spaces, else two spaces. */
export function indentUnit(text: string): string {
  let tabs = 0
  let spaces = 0
  let width = 0
  for (const line of text.split('\n')) {
    const lead = /^(\t|[ ]{2,8})(?=\S)/.exec(line)?.[1]
    if (lead === undefined) continue
    if (lead === '\t') tabs++
    else {
      spaces++
      width = width ? Math.min(width, lead.length) : lead.length
    }
  }
  if (tabs > spaces) return '\t'
  return ' '.repeat(width || 2)
}

/** A replacement of `[from, to)` and the selection to restore after it. */
export interface IndentEdit {
  from: number
  to: number
  insert: string
  start: number
  end: number
}

/** The edit Tab (or Shift+Tab) makes: inserts the unit at the caret, or shifts every selected line. */
export function indentEdit(
  value: string,
  start: number,
  end: number,
  unit: string,
  outdent: boolean,
): IndentEdit | null {
  if (!outdent && !value.slice(start, end).includes('\n')) {
    const at = start + unit.length
    return { from: start, to: end, insert: unit, start: at, end: at }
  }
  const from = value.lastIndexOf('\n', start - 1) + 1
  // A selection ending at the start of a line leaves that line alone.
  const last = end > start && value[end - 1] === '\n' ? end - 1 : end
  const stop = value.indexOf('\n', last)
  const to = stop < 0 ? value.length : stop
  const lead = unit === '\t' ? /^(\t| {1,2})/ : new RegExp(`^(\\t| {1,${unit.length}})`)
  const before = value.slice(from, to).split('\n')
  const after = before.map((l) => (outdent ? l.replace(lead, '') : l && unit + l))
  const insert = after.join('\n')
  const total = insert.length - (to - from)
  if (!total) return null
  const first = after[0]!.length - before[0]!.length
  return {
    from,
    to,
    insert,
    start: Math.max(from, start + first),
    end: Math.max(from, end + total),
  }
}

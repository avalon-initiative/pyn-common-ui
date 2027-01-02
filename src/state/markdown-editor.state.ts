import type { IndentEdit } from './text-editor.state'

export type MarkdownFormat =
  'heading' | 'bold' | 'italic' | 'quote' | 'code' | 'link' | 'bulleted' | 'numbered' | 'task'

const LIST = /^(?:[-*+] \[[ xX]\] |[-*+] |\d+\. )/

const LINES = {
  heading: { has: /^### /, strip: /^#{1,6} /, add: () => '### ' },
  quote: { has: /^> /, strip: /^> /, add: () => '> ' },
  bulleted: { has: /^[-*+] (?!\[[ xX]\] )/, strip: LIST, add: () => '- ' },
  numbered: { has: /^\d+\. /, strip: LIST, add: (i: number) => `${i + 1}. ` },
  task: { has: /^[-*+] \[[ xX]\] /, strip: LIST, add: () => '- [ ] ' },
}

function prefixLines(
  value: string,
  start: number,
  end: number,
  { has, strip, add }: (typeof LINES)[keyof typeof LINES],
): IndentEdit {
  const from = start === 0 ? 0 : value.lastIndexOf('\n', start - 1) + 1
  // A selection ending right after a line break does not take the next line.
  const last = end > start && value[end - 1] === '\n' ? end - 1 : end
  const next = value.indexOf('\n', last)
  const to = next === -1 ? value.length : next
  const lines = value.slice(from, to).split('\n')
  const remove = lines.every((l) => has.test(l))
  const insert = lines
    .map((l, i) => (remove ? l.replace(has, '') : add(i) + l.replace(strip, '')))
    .join('\n')
  if (start !== end) return { from, to, insert, start: from, end: from + insert.length }
  const caret = Math.max(from, start + insert.length - (to - from))
  return { from, to, insert, start: caret, end: caret }
}

function wrap(value: string, start: number, end: number, mark: string): IndentEdit {
  // Markdown marks must touch the text, so surrounding spaces stay outside.
  const raw = value.slice(start, end)
  if (raw.trim()) {
    start += raw.length - raw.trimStart().length
    end -= raw.length - raw.trimEnd().length
  }
  const text = value.slice(start, end)
  const n = mark.length
  if (value.slice(start - n, start) === mark && value.slice(end, end + n) === mark)
    return { from: start - n, to: end + n, insert: text, start: start - n, end: end - n }
  if (text.length >= 2 * n && text.startsWith(mark) && text.endsWith(mark)) {
    const insert = text.slice(n, -n)
    return { from: start, to: end, insert, start, end: start + insert.length }
  }
  return { from: start, to: end, insert: mark + text + mark, start: start + n, end: end + n }
}

function link(value: string, start: number, end: number): IndentEdit {
  const text = value.slice(start, end)
  if (/^https?:\/\/\S+$/.test(text))
    return { from: start, to: end, insert: `[](${text})`, start: start + 1, end: start + 1 }
  const insert = `[${text}](url)`
  const url = start + text.length + 3
  return text
    ? { from: start, to: end, insert, start: url, end: url + 3 }
    : { from: start, to: end, insert, start: start + 1, end: start + 1 }
}

function codeBlock(value: string, start: number, end: number): IndentEdit {
  const text = value.slice(start, end).replace(/\n$/, '')
  const before = start === 0 || value[start - 1] === '\n' ? '' : '\n'
  const after = end === value.length || value[end] === '\n' ? '' : '\n'
  const open = `${before}\`\`\`\n`
  return {
    from: start,
    to: end,
    insert: `${open}${text}\n\`\`\`${after}`,
    start: start + open.length,
    end: start + open.length + text.length,
  }
}

/** The edit a toolbar button makes to the selection `[start, end)`. */
export function formatEdit(
  format: MarkdownFormat,
  value: string,
  start: number,
  end: number,
): IndentEdit {
  if (format === 'bold') return wrap(value, start, end, '**')
  if (format === 'italic') return wrap(value, start, end, '_')
  if (format === 'code')
    return value.slice(start, end).includes('\n')
      ? codeBlock(value, start, end)
      : wrap(value, start, end, '`')
  if (format === 'link') return link(value, start, end)
  return prefixLines(value, start, end, LINES[format])
}

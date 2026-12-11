const BREAK = /(\r\n|\r|\n)/

export const toLf = (text: string) => text.replace(/\r\n?/g, '\n')

export const firstBreak = (text: string) => BREAK.exec(text)?.[0]

// Puts each line's own break back on an edited "\n" text; new breaks copy a neighbour's.
export function keepLineEndings(old: string, edited: string, usual: string): string {
  const parts = old.split(BREAK)
  const lines = parts.filter((_, i) => i % 2 === 0)
  const breaks = parts.filter((_, i) => i % 2 === 1)
  const next = edited.split('\n')
  const shorter = Math.min(lines.length, next.length)
  let head = 0
  while (head < shorter && lines[head] === next[head]) head++
  let tail = 0
  while (tail < shorter - head && lines.at(-1 - tail) === next.at(-1 - tail)) tail++

  const oldEnd = lines.length - tail
  const newEnd = next.length - tail
  const own = (i: number) => {
    if (i < head) return breaks[i]
    if (i >= newEnd) return breaks[i - newEnd + oldEnd]
    // The last edited line keeps the break that closed the edited region.
    if (i === newEnd - 1) return oldEnd > head ? breaks[oldEnd - 1] : undefined
    return i < oldEnd - 1 ? breaks[i] : undefined
  }

  let out = ''
  let previous: string | undefined
  for (let i = 0; i < next.length - 1; i++) {
    previous = own(i) ?? previous ?? usual
    out += next[i] + previous
  }
  return out + next.at(-1)
}

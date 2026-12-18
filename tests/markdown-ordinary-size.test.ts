import { describe, expect, it } from 'vitest'
import { renderMarkdown } from '../src/state/markdown.state'

describe('large ordinary Markdown', () => {
  it('keeps the formatting of a table with thousands of rows', () => {
    const row = (n: number) => `| ${n} | props/crate_${n}.fbx | 12 MB | exclusive |\n`
    const table = '| # | File | Size | Mode |\n|---|---|---|---|\n'
    const source = table + Array.from({ length: 2500 }, (_, n) => row(n)).join('')
    expect(source.length).toBeLessThan(128 * 1024)
    const html = renderMarkdown(source, null, '')
    expect(html).toContain('<table')
    expect(html).toContain('<td>props/crate_2499.fbx</td>')
  })
})

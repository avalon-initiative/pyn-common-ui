import { PARSE_TIME_MS } from '../src/state/markdown.state'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import {
  DIFF_FILE_LINES,
  DIFF_MAX_LINES,
  LINE_LIMIT,
  MARKDOWN_LIMIT,
  NESTING_LIMIT,
  PynCodeView,
  PynDiffFile,
  PynDiffView,
  capLines,
  renderMarkdown,
} from '../src'
import { deferredPaths } from '../src/state/diff.state'
import type { DiffFile } from '../src/types/diff.types'

const file = (path: string, n: number): DiffFile => ({
  path,
  status: 'added',
  additions: n,
  deletions: 0,
  hunks: [
    {
      header: '@@',
      lines: Array.from({ length: n }, (_, i) => ({
        kind: 'add' as const,
        newNo: i + 1,
        text: 'x',
      })),
    },
  ],
})

describe('code view cap', () => {
  it('counts every line and keeps the first ones', () => {
    expect(capLines('a\nb\n', 2)).toEqual({ text: 'a\nb\n', total: 2, capped: false })
    expect(capLines('a\nb\nc', 2)).toEqual({ text: 'a\nb\n', total: 3, capped: true })
    expect(capLines('', 2)).toEqual({ text: '', total: 0, capped: false })
  })

  it('renders no more than maxLines and says so', () => {
    const w = mount(PynCodeView, { props: { text: '\n'.repeat(LINE_LIMIT + 5), maxLines: 30 } })
    expect(w.findAll('[data-line]')).toHaveLength(30)
    expect(w.find('[data-capped]').text()).toContain('first 30 of 20,005 lines')
  })

  it('shows every line of a long file through a window', () => {
    const w = mount(PynCodeView, { props: { text: 'x\n'.repeat(200_000) } })
    const rows = w.findAll('[data-line]')
    expect(rows.length).toBeGreaterThan(0)
    expect(rows.length).toBeLessThan(500)
    expect(w.find('[data-capped]').exists()).toBe(false)
    expect(w.attributes('aria-label')).toBe('Code, 200,000 lines')
    expect(w.find('#L1').attributes('aria-setsize')).toBe('200000')
    expect(w.find('#L1').attributes('aria-posinset')).toBe('1')
  })

  it('keeps every line in the page up to the threshold', () => {
    const w = mount(PynCodeView, { props: { text: 'x\n'.repeat(60), virtualAbove: 60 } })
    expect(w.findAll('[data-line]')).toHaveLength(60)
    expect(w.attributes('data-virtual')).toBeUndefined()
  })

  it('copies the marked range from the source when nothing is selected', async () => {
    const text = Array.from({ length: 300 }, (_, i) => `row ${i + 1}`).join('\n')
    const w = mount(PynCodeView, {
      props: { text, virtualAbove: 10, range: { start: 250, end: 252 } },
      attachTo: document.body,
    })
    const data: Record<string, string> = {}
    const event = new Event('copy', { bubbles: true, cancelable: true }) as ClipboardEvent
    Object.defineProperty(event, 'clipboardData', {
      value: { setData: (k: string, v: string) => (data[k] = v) },
    })
    w.element.dispatchEvent(event)
    expect(data['text/plain']).toBe('row 250\nrow 251\nrow 252')
    w.unmount()
  })

  it('leaves a very large file plain and says so', () => {
    const w = mount(PynCodeView, {
      props: { text: 'x = 1;\n'.repeat(60_000), language: 'javascript' },
    })
    expect(w.find('[data-plain]').exists()).toBe(true)
  })

  it('shows no notice for a small file', () => {
    const w = mount(PynCodeView, { props: { text: 'a\n' } })
    expect(w.find('[data-capped]').exists()).toBe(false)
  })
})

describe('diff caps', () => {
  it('defers big files and files past the total budget', () => {
    const files = [file('big', DIFF_FILE_LINES + 1)]
    for (let i = 0; i < 5; i++) files.push(file(`f${i}`, DIFF_FILE_LINES))
    expect([...deferredPaths(files)]).toEqual(['big', 'f4'])
  })

  it('renders a deferred file only after Load diff', async () => {
    const w = mount(PynDiffFile, { props: { file: file('a', DIFF_FILE_LINES + 1) } })
    expect(w.find('table').exists()).toBe(false)
    await w.find('[data-held] button').trigger('click')
    expect(w.findAll('[data-row]')).toHaveLength(DIFF_FILE_LINES + 1)
  })

  it('keeps a rendered file rendered when context grows it', async () => {
    const w = mount(PynDiffFile, { props: { file: file('a', 2) } })
    await w.setProps({ file: file('a', DIFF_FILE_LINES + 1) })
    expect(w.find('table').exists()).toBe(true)
  })

  it('waits for the content before treating a file as rendered', async () => {
    const w = mount(PynDiffFile, { props: { file: file('a', 0) } })
    await w.setProps({ file: file('a', DIFF_FILE_LINES + 1) })
    expect(w.find('[data-held]').exists()).toBe(true)
  })

  it('offers no loading past the hard limit', () => {
    const w = mount(PynDiffFile, { props: { file: file('a', DIFF_MAX_LINES + 1) } })
    expect(w.find('[data-held]').text()).toContain('too large')
    expect(w.find('[data-held] button').exists()).toBe(false)
  })

  it('lists the threads of a deferred file below it', () => {
    const w = mount(PynDiffFile, {
      props: {
        file: file('a', 3),
        deferred: true,
        discussion: {
          owner: 'o',
          name: 'n',
          threads: [],
          pending: [{ path: 'a', side: 'right', line: 2, body: 'note here' }],
        },
      },
    })
    expect(w.find('[data-rest]').text()).toContain('note here')
  })

  it('applies the budget in the diff view', () => {
    const files = Array.from({ length: 5 }, (_, i) => file(`f${i}`, DIFF_FILE_LINES))
    const w = mount(PynDiffView, { props: { files } })
    expect(w.findAll('table')).toHaveLength(4)
    expect(w.findAll('[data-held]')).toHaveLength(1)
  }, 30_000)
})

describe('markdown cap', () => {
  const render = (src: string) => renderMarkdown(src, null, '')

  it('shows a long source as escaped plain text', () => {
    const html = render(`<b>**x**</b>\n${'a'.repeat(MARKDOWN_LIMIT)}`)
    expect(html).toContain('data-capped')
    expect(html).toContain('&lt;b&gt;**x**')
    expect(html).not.toContain('<strong>')
  })

  it('falls back when nesting overflows the parser', () => {
    expect(render('>'.repeat(40_000))).toContain('data-capped')
  }, 30_000)

  it('falls back fast on unmatched emphasis delimiters', () => {
    for (const unit of ['**a', '_a', '*a_']) {
      const start = performance.now()
      expect(render(unit.repeat(40_000))).toContain('data-capped')
      expect(performance.now() - start).toBeLessThan(1000)
    }
  })

  it('falls back on quotes and lists nested past the limit', () => {
    expect(render(`${'> '.repeat(NESTING_LIMIT + 1)}x`)).toContain('data-capped')
    expect(render(`${' '.repeat(NESTING_LIMIT * 2 + 1)}- x`)).toContain('data-capped')
  })

  it('falls back fast on every mix of list markers, quotes and tabs', () => {
    const tabs = Array.from({ length: 400 }, (_, i) => `${'\t'.repeat(i)}- x`).join('\n')
    for (const src of ['- '.repeat(60000), '> - '.repeat(30000), '1. '.repeat(40000), tabs]) {
      const start = performance.now()
      expect(render(src)).toContain('data-capped')
      expect(performance.now() - start).toBeLessThan(300)
    }
  })

  // The slowest repeated patterns of a search over short units, each filled to the size cap.
  it.each([
    '*|',
    '_!',
    '*<b>',
    '- <b>',
    '</p><b>',
    '<!--> ',
    '=<!--',
    '\\```\n',
    '- \n',
    '![a](b)',
    '[a](b)',
    '&#x;(> - <details>*',
    'http://a.b <details>      ',
    '| a | b |\n# a\n',
  ])(
    'stays fast on %j repeated',
    (unit) => {
      const src = unit.repeat(Math.ceil(MARKDOWN_LIMIT / unit.length)).slice(0, MARKDOWN_LIMIT)
      const start = performance.now()
      render(src)
      // Room for the last step of a stopped parse, and for the sanitizer.
      expect(performance.now() - start).toBeLessThan(PARSE_TIME_MS + 500)
    },
    30_000,
  )

  it('formats nesting up to the limit', () => {
    const list = Array.from({ length: 20 }, (_, i) => `${'  '.repeat(i)}- item ${i}`).join('\n')
    const html = render(`${list}\n\n${'> '.repeat(20)}quoted`)
    expect(html).not.toContain('data-capped')
    expect(html.match(/<ul>/g)).toHaveLength(20)
    expect(html.match(/<blockquote>/g)).toHaveLength(20)
  })

  it('formats an ordinary paragraph that has many delimiters', () => {
    const para = `${'word *em* and __strong__ and snake_case_name, plain text here. '.repeat(500)}`
    expect(para.length).toBeGreaterThan(30_000)
    const html = render(para)
    expect(html).not.toContain('data-capped')
    expect(html.match(/<em>em<\/em>/g)).toHaveLength(500)
    expect(html.match(/<strong>strong<\/strong>/g)).toHaveLength(500)
    expect(html).toContain('snake_case_name')
  })

  it('numbers many identical headings without rescanning them', () => {
    const html = render('# a\n'.repeat(4000))
    expect(html).toContain('id="a-3999"')
  }, 30_000)
})

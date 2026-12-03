import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import {
  DIFF_FILE_LINES,
  DIFF_MAX_LINES,
  LINE_LIMIT,
  MARKDOWN_LIMIT,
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

  it('renders no more than the limit and says so', () => {
    const w = mount(PynCodeView, { props: { text: '\n'.repeat(LINE_LIMIT + 5) } })
    expect(w.findAll('[data-line]')).toHaveLength(LINE_LIMIT)
    expect(w.find('[data-capped]').text()).toContain('first 20,000 of 20,005 lines')
  }, 30_000)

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

  it('numbers many identical headings without rescanning them', () => {
    const html = render('# a\n'.repeat(4000))
    expect(html).toContain('id="a-3999"')
  }, 30_000)
})

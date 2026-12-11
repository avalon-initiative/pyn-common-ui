import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PynDiffView } from '../src'
import { diffFiles, sourceFile } from '../src/stories/diff-data'
import type { PullThread } from '../src/types/pull-request.types'

const line = sourceFile.hunks[0]!.lines.find((l) => l.kind === 'add')!.newNo!
const thread: PullThread = {
  id: 7,
  path: sourceFile.path,
  side: 'right',
  line,
  original_line: line,
  outdated: false,
  resolved: false,
  comments: [
    { id: 1, author: { user: 'ann' }, body: 'Why this?', created_at: '2026-12-01T00:00:00Z' },
  ],
} as PullThread
const discussion = { owner: 'o', name: 'n', threads: [thread] }

const scrolled: string[] = []
const mounted: ReturnType<typeof mount>[] = []
const view = (props: object = {}) => {
  const w = mount(PynDiffView, {
    attachTo: document.body,
    props: { files: diffFiles, discussion, ...props },
  })
  mounted.push(w)
  return w
}
const settle = async () => {
  await nextTick()
  await nextTick()
}
const conversation = () => document.querySelector('#thread-7 [data-comment]')

beforeEach(() => {
  scrolled.length = 0
  Element.prototype.scrollIntoView = vi.fn(function (this: Element) {
    scrolled.push(this.id)
  })
  window.location.hash = '#thread-7'
})
afterEach(() => {
  mounted.splice(0).forEach((w) => w.unmount())
  delete (Element.prototype as Partial<Element>).scrollIntoView
  window.location.hash = ''
})

describe('a link to a review thread', () => {
  it('opens a file marked viewed and keeps the mark', async () => {
    const w = view({ viewed: [sourceFile.path] })
    await settle()
    expect(conversation()).not.toBeNull()
    expect(scrolled).toEqual(['thread-7'])
    expect(w.emitted('update:viewed')).toBeUndefined()
  })

  it('opens a resolved thread', async () => {
    view({ discussion: { ...discussion, threads: [{ ...thread, resolved: true }] } })
    await settle()
    expect(conversation()).not.toBeNull()
    expect(scrolled).toEqual(['thread-7'])
  })

  it('clears a filter that hides the file, once the diff has loaded', async () => {
    const w = view({ filter: 'nothing-matches', loading: true, files: [] })
    await settle()
    expect(scrolled).toEqual([])
    await w.setProps({ loading: false, files: diffFiles })
    await settle()
    expect(w.emitted('update:filter')).toEqual([['']])
    expect(conversation()).not.toBeNull()
    expect(scrolled).toEqual(['thread-7'])
  })

  it('reveals once, and again for a new hash', async () => {
    const w = view()
    await settle()
    await w.find(`[aria-label="Collapse ${sourceFile.path}"]`).trigger('click')
    // The app drops and reloads its threads.
    await w.setProps({ discussion: { ...discussion, threads: [] } })
    await w.setProps({ discussion })
    await settle()
    expect(conversation()).toBeNull()
    for (const hash of ['', '#thread-7']) {
      window.location.hash = hash
      window.dispatchEvent(new HashChangeEvent('hashchange'))
      await settle()
    }
    expect(conversation()).not.toBeNull()
  })

  it('lets a viewed file be expanded by hand', async () => {
    window.location.hash = ''
    const w = view({ viewed: [sourceFile.path] })
    expect(conversation()).toBeNull()
    await w.find(`[aria-label="Expand ${sourceFile.path}"]`).trigger('click')
    expect(conversation()).not.toBeNull()
  })
})

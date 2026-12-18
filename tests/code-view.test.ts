import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CODE_VIEW_MAX_LINES, PynCodeView, widestLine } from '../src'

enableAutoUnmount(afterEach)

let top = 0
const observers: { disconnect: ReturnType<typeof vi.fn>; cb: () => void }[] = []

class FakeObserver {
  disconnect = vi.fn()
  cb: () => void
  constructor(cb: () => void) {
    this.cb = cb
    observers.push(this)
  }
  observe() {}
  unobserve() {}
}

let laidOut = true
let band: HTMLElement | null = null
beforeEach(() => {
  top = 0
  laidOut = true
  band = null
  observers.length = 0
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
    void Promise.resolve().then(() => cb(0))
    return 1
  })
  vi.stubGlobal('cancelAnimationFrame', () => {})
  vi.stubGlobal('IntersectionObserver', FakeObserver)
  vi.stubGlobal('ResizeObserver', FakeObserver)
  vi.spyOn(HTMLElement.prototype, 'getClientRects').mockImplementation(function (
    this: HTMLElement,
  ) {
    return (laidOut ? [{}] : []) as unknown as DOMRectList
  })
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
    this: HTMLElement,
  ) {
    if (this === band) return { top: 100, bottom: 340, height: 240, width: 0 } as DOMRect
    const code = this.hasAttribute('data-code')
    return { top: code ? top : 0, bottom: code ? top : 0, height: 0, width: 0 } as DOMRect
  })
  Object.defineProperty(window, 'innerHeight', { value: 800, configurable: true })
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
  document.getSelection()?.removeAllRanges()
})

const numbered = (n: number) => Array.from({ length: n }, (_, i) => `row ${i + 1}`).join('\n')
const flush = async (w: ReturnType<typeof mount>) => {
  await Promise.resolve()
  await w.vm.$nextTick()
}
const shownLines = (w: ReturnType<typeof mount>) =>
  w.findAll('[data-line]').map((a) => Number(a.attributes('data-line')))

async function scrollTo(w: ReturnType<typeof mount>, line: number) {
  top = -(line - 1) * 24
  window.dispatchEvent(new Event('scroll'))
  await flush(w)
}

function copyEvent(target: Element) {
  const data: Record<string, string> = {}
  const event = new Event('copy', { bubbles: true, cancelable: true }) as ClipboardEvent
  Object.defineProperty(event, 'clipboardData', {
    value: { setData: (k: string, v: string) => (data[k] = v) },
  })
  target.dispatchEvent(event)
  return { text: data['text/plain'], prevented: event.defaultPrevented }
}

const textOf = (w: ReturnType<typeof mount>, line: number) =>
  w.find(`#L${line}`).element.lastElementChild!.firstChild!

function select(a: Node, ao: number, b: Node, bo: number) {
  document.getSelection()!.setBaseAndExtent(a, ao, b, bo)
  document.dispatchEvent(new Event('selectionchange'))
}

describe('code view window', () => {
  it('moves with the scroll position', async () => {
    const w = mount(PynCodeView, { props: { text: numbered(10_000) }, attachTo: document.body })
    expect(shownLines(w)[0]).toBe(1)
    await scrollTo(w, 5000)
    const lines = shownLines(w)
    expect(lines).not.toContain(1)
    expect(lines).toContain(5000)
    expect(lines.length).toBeLessThan(500)
    w.unmount()
  })

  it('switches to a window just above the threshold', () => {
    const at = mount(PynCodeView, { props: { text: numbered(5000) } })
    const over = mount(PynCodeView, { props: { text: numbered(5001) } })
    expect(at.attributes('data-virtual')).toBeUndefined()
    expect(at.findAll('[data-line]')).toHaveLength(5000)
    expect(over.attributes('data-virtual')).toBe('true')
    expect(over.findAll('[data-line]').length).toBeLessThan(500)
  })

  it('cuts a file past the line limit and offers the download', () => {
    const at = mount(PynCodeView, { props: { text: 'x\n'.repeat(CODE_VIEW_MAX_LINES) } })
    expect(at.find('[data-capped]').exists()).toBe(false)
    expect(at.find('#L1').attributes('aria-setsize')).toBe('500000')
    const over = mount(PynCodeView, { props: { text: 'x\n'.repeat(CODE_VIEW_MAX_LINES + 1) } })
    expect(over.find('[data-capped]').text()).toContain('first 500,000 of 500,001 lines')
    expect(over.find('#L1').attributes('aria-setsize')).toBe('500000')
  })

  it('swaps plain rows for highlighted ones', async () => {
    vi.useFakeTimers()
    const w = mount(PynCodeView, {
      props: { text: 'const a = 1\n'.repeat(6000), language: 'javascript' },
    })
    expect(w.find('.hljs-keyword').exists()).toBe(false)
    expect(w.find('#L1').text()).toContain('const a = 1')
    await vi.advanceTimersByTimeAsync(1)
    expect(w.find('.hljs-keyword').exists()).toBe(true)
    expect(w.find('#L1').text()).toContain('const a = 1')
    vi.useRealTimers()
  })

  it('gives the code the width of its longest line', () => {
    expect(widestLine(['ab', 'a\tb', '你好', ''])).toBe(9)
    expect(widestLine(['你好你好', 'abc'])).toBe(8)
    const w = mount(PynCodeView, { props: { text: `${'x'.repeat(300)}\n`.repeat(6000) } })
    expect(w.find('[data-code]').attributes('style')).toContain('--pyn-code-cols: 300')
  })

  it('waits for a hidden view to be shown', async () => {
    laidOut = false
    const w = mount(PynCodeView, {
      props: { text: numbered(10_000), range: { start: 6000, end: 6000 } },
      attachTo: document.body,
    })
    top = -6000 * 24
    expect(w.find('#L6000').exists()).toBe(false)
    laidOut = true
    observers[0].cb()
    await flush(w)
    await flush(w)
    expect(shownLines(w)).toContain(6000)
    w.unmount()
  })

  it('keeps to the visible part of a scroll container taller than the window', async () => {
    const host = document.createElement('div')
    host.setAttribute('style', 'overflow-y: auto')
    document.body.append(host)
    band = host
    const w = mount(PynCodeView, { props: { text: numbered(10_000) }, attachTo: host })
    top = 100 - 3000 * 24
    window.dispatchEvent(new Event('scroll'))
    await flush(w)
    const lines = shownLines(w)
    expect(lines).toContain(3000)
    expect(lines[lines.length - 1]).toBeLessThan(3000 + 10 + 61)
    w.unmount()
  })

  it('stops listening and observing once unmounted', () => {
    const add = vi.spyOn(document, 'addEventListener')
    const remove = vi.spyOn(document, 'removeEventListener')
    const winRemove = vi.spyOn(window, 'removeEventListener')
    const w = mount(PynCodeView, { props: { text: numbered(6000) }, attachTo: document.body })
    expect(observers.length).toBeGreaterThan(0)
    const added = add.mock.calls
      .map((c) => c[0])
      .filter((t) => t === 'copy' || t === 'selectionchange')
    expect(added.sort()).toEqual(['copy', 'selectionchange'])
    w.unmount()
    const removed = remove.mock.calls
      .map((c) => c[0])
      .filter((t) => t === 'copy' || t === 'selectionchange')
    expect(removed.sort()).toEqual(['copy', 'selectionchange'])
    expect(winRemove.mock.calls.map((c) => c[0])).toEqual(
      expect.arrayContaining(['scroll', 'resize']),
    )
    for (const o of observers) expect(o.disconnect).toHaveBeenCalled()
  })
})

describe('code view copy', () => {
  const mountBig = () =>
    mount(PynCodeView, {
      props: { text: numbered(1000), virtualAbove: 10 },
      attachTo: document.body,
    })

  it('copies what is selected inside the rows', () => {
    const w = mountBig()
    select(textOf(w, 3), 2, textOf(w, 5), 5)
    expect(copyEvent(w.find('#L3').element).text).toBe('w 3\nrow 4\nrow 5')
    w.unmount()
  })

  it('copies the whole file when everything is selected', () => {
    const w = mountBig()
    select(document.body, 0, document.body, document.body.childNodes.length)
    expect(copyEvent(document.body).text).toBe(numbered(1000))
    w.unmount()
  })

  it('keeps the ends of a selection in the page while it scrolls away', async () => {
    const w = mountBig()
    await scrollTo(w, 400)
    select(textOf(w, 400), 4, textOf(w, 405), 3)
    await flush(w)
    await scrollTo(w, 900)
    expect(w.find('#L400').attributes('data-apart')).toBe('true')
    expect(w.find('#L400').attributes('style')).toContain('top: 9576px')
    expect(shownLines(w).length).toBeLessThan(500)
    select(textOf(w, 400), 4, textOf(w, 905), 2)
    await flush(w)
    const { text } = copyEvent(w.find('#L905').element)
    expect(text).toBe(numbered(905).split('\n').slice(399).join('\n').slice(4, -5))
  })

  it('pins the ends even when the scroll comes before the selection event', async () => {
    const w = mountBig()
    document.getSelection()!.setBaseAndExtent(textOf(w, 3), 1, textOf(w, 4), 2)
    await scrollTo(w, 900)
    expect(w.find('#L3').attributes('data-apart')).toBe('true')
    expect(w.find('#L4').attributes('data-apart')).toBe('true')
  })

  it('lets go of the rows once the selection is gone', async () => {
    const w = mountBig()
    select(textOf(w, 3), 1, textOf(w, 4), 2)
    await flush(w)
    await scrollTo(w, 900)
    expect(w.find('#L3').exists()).toBe(true)
    document.getSelection()!.removeAllRanges()
    document.dispatchEvent(new Event('selectionchange'))
    await flush(w)
    expect(w.find('#L3').exists()).toBe(false)
  })

  it('keeps text outside the code with the code from the source', () => {
    const p = document.createElement('p')
    p.textContent = 'before'
    document.body.prepend(p)
    const w = mountBig()
    select(p.firstChild!, 3, textOf(w, 2), 3)
    const { text } = copyEvent(w.find('#L2').element)
    expect(text).toContain('ore')
    expect(text).toContain('row 1\nrow')
    expect(text!.endsWith('row')).toBe(true)
    w.unmount()
  })
})

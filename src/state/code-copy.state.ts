/** Copy for windowed code views: the text comes from the source, not from the rows that happen to be in the page. */

export interface CopyView {
  el: () => HTMLElement | undefined
  lines: () => string[]
  /** Line numbers (from 1) that must stay in the page because a selection ends in them. */
  pin: (lines: number[]) => void
}

type Edge = { line: number; col: number }
type Point = { kind: 'row'; edge: Edge } | { kind: 'gap'; edge: Edge | null } | { kind: 'out' }
const views = new Set<CopyView>()
const lineOf = (row: Element) => Number(row.getAttribute('aria-posinset')) - 1

function locate(view: CopyView, node: Node, offset: number): Point {
  const el = view.el()
  if (!el || !el.contains(node)) return { kind: 'out' }
  const lines = view.lines()
  const base = node instanceof Element ? node : node.parentElement
  const row = base?.closest('[role="listitem"]')
  if (row && el.contains(row)) {
    const line = lineOf(row)
    const len = lines[line]?.length ?? 0
    const content = row.lastElementChild
    let col = 0
    if (content?.contains(node)) {
      const r = document.createRange()
      r.setStart(content, 0)
      r.setEnd(node, offset)
      col = r.toString().length
    } else if (node === row && offset > 1) col = len
    return { kind: 'row', edge: { line, col: Math.min(col, len) } }
  }
  const kids = el.children
  if (!kids.length) return { kind: 'gap', edge: null }
  if (offset < kids.length) return { kind: 'gap', edge: { line: lineOf(kids[offset]), col: 0 } }
  const line = lineOf(kids[kids.length - 1])
  return { kind: 'gap', edge: { line, col: lines[line]?.length ?? 0 } }
}

function liveRange(): Range | null {
  const sel = window.getSelection()
  return sel && sel.rangeCount && !sel.isCollapsed ? sel.getRangeAt(0) : null
}

// Rows holding the ends of a selection stay in the page, so scrolling never moves an end or loses it.
export function pinEnds() {
  const sel = window.getSelection()
  const r = sel && sel.rangeCount ? sel.getRangeAt(0) : null
  for (const view of views) {
    const el = view.el()
    const lines: number[] = []
    if (r && el) {
      for (const [node, offset] of [
        [r.startContainer, r.startOffset],
        [r.endContainer, r.endOffset],
      ] as const) {
        const at = locate(view, node, offset)
        if (at.kind === 'row') lines.push(at.edge.line + 1)
      }
    }
    view.pin(lines)
  }
}

function slice(lines: string[], from: Edge, to: Edge): string {
  const a = from.line * 1e9 + from.col > to.line * 1e9 + to.col ? to : from
  const b = a === from ? to : from
  const part = lines.slice(a.line, b.line + 1)
  if (!part.length) return ''
  part[part.length - 1] = part[part.length - 1].slice(0, b.col)
  part[0] = part[0].slice(a.col)
  return part.join('\n')
}

function selected(view: CopyView, r: Range): string {
  const lines = view.lines()
  const s = locate(view, r.startContainer, r.startOffset)
  const e = locate(view, r.endContainer, r.endOffset)
  const last = Math.max(0, lines.length - 1)
  const top: Edge = { line: 0, col: 0 }
  const bottom: Edge = { line: last, col: lines[last]?.length ?? 0 }
  const from = s.kind === 'out' ? top : (s.edge ?? top)
  const to = e.kind === 'out' ? bottom : (e.edge ?? bottom)
  return slice(lines, from, to)
}

function onCopy(ev: ClipboardEvent) {
  const r = liveRange()
  if (!r || !ev.clipboardData) return
  const hit = [...views].filter((v) => {
    const el = v.el()
    return el && r.intersectsNode(el)
  })
  if (!hit.length) return
  hit.sort((a, b) =>
    a.el()!.compareDocumentPosition(b.el()!) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
  )
  let text: string
  if (hit.length === 1 && hit[0].el()!.contains(r.commonAncestorContainer)) {
    text = selected(hit[0], r)
  } else {
    const frag = r.cloneContents()
    const codes = frag.querySelectorAll('[data-code]')
    if (codes.length !== hit.length) return
    hit.forEach((v, i) => {
      codes[i].removeAttribute('style')
      codes[i].replaceChildren(document.createTextNode(selected(v, r)))
    })
    const box = document.createElement('div')
    box.style.cssText = 'position:fixed;left:-99999px;top:0;white-space:pre-wrap'
    box.append(frag)
    document.body.append(box)
    try {
      text = box.innerText ?? box.textContent ?? ''
    } finally {
      box.remove()
    }
  }
  ev.clipboardData.setData('text/plain', text)
  ev.preventDefault()
}

/** Makes the view's selections copy from its source; returns the function that stops it. */
export function trackCopy(view: CopyView): () => void {
  if (!views.size) {
    document.addEventListener('selectionchange', pinEnds)
    document.addEventListener('copy', onCopy)
  }
  views.add(view)
  return () => {
    views.delete(view)
    view.pin([])
    if (!views.size) {
      document.removeEventListener('selectionchange', pinEnds)
      document.removeEventListener('copy', onCopy)
    }
  }
}

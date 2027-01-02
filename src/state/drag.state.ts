import { onBeforeUnmount, ref } from 'vue'

export interface Drag {
  from: number
  to: number
  dx: number
  width: number
}

export interface DragSpan {
  left: number
  right: number
}

const THRESHOLD = 5

/** Keeps the dragged item within the row and finds the place its leading edge has passed. */
export function dragTarget(spans: DragSpan[], from: number, moved: number): Drag {
  const me = spans[from]!
  const dx = Math.max(
    spans[0]!.left - me.left,
    Math.min(spans[spans.length - 1]!.right - me.right, moved),
  )
  const edge = dx < 0 ? me.left + dx : me.right + dx
  let to = from
  spans.forEach((s, i) => {
    const mid = (s.left + s.right) / 2
    if (i < from && edge < mid) to = Math.min(to, i)
    if (i > from && edge > mid) to = Math.max(to, i)
  })
  return { from, to, dx, width: me.right - me.left }
}

/** How far the item at `index` is drawn from its place during a drag. */
export function slideBy(drag: Drag, index: number): number {
  if (index === drag.from) return drag.dx
  if (index > drag.from && index <= drag.to) return -drag.width
  if (index < drag.from && index >= drag.to) return drag.width
  return 0
}

/** Mouse or pen dragging along the x axis only; Escape cancels. Touch scrolls. */
export function useRowDrag(drop: (from: number, to: number) => void) {
  const drag = ref<Drag | null>(null)
  /** True for the click that ends a drag, which must not select. */
  let dragged = false
  let stop: (() => void) | undefined

  function start(e: PointerEvent, from: number, spans: () => DragSpan[]) {
    dragged = false
    if (e.pointerType === 'touch' || e.button !== 0) return
    stop?.()
    const at = spans()
    const startX = e.clientX
    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== e.pointerId) return
      const dx = ev.clientX - startX
      if (!drag.value && Math.abs(dx) < THRESHOLD) return
      ev.preventDefault()
      dragged = true
      drag.value = dragTarget(at, from, dx)
    }
    const up = (ev: PointerEvent) => {
      if (ev.pointerId !== e.pointerId) return
      const done = drag.value
      stop?.()
      if (done && done.from !== done.to) drop(done.from, done.to)
    }
    const cancel = (ev: PointerEvent) => {
      if (ev.pointerId === e.pointerId) stop?.()
    }
    const key = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') stop?.()
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', cancel)
    window.addEventListener('keydown', key)
    stop = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', cancel)
      window.removeEventListener('keydown', key)
      drag.value = null
      stop = undefined
    }
  }
  const cancel = () => stop?.()
  onBeforeUnmount(cancel)

  return { drag, start, cancel, wasDragged: () => dragged }
}

import { onBeforeUnmount, ref } from 'vue'

export interface ColumnDrag {
  from: number
  to: number
  dx: number
  width: number
}

interface Span {
  left: number
  right: number
}

const THRESHOLD = 5

/** Keeps the dragged column within the row and finds the place its leading edge has passed. */
export function dragTarget(spans: Span[], from: number, moved: number): ColumnDrag {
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

/** How far the column at `index` is drawn from its place during a drag. */
export function slideBy(drag: ColumnDrag, index: number): number {
  if (index === drag.from) return drag.dx
  if (index > drag.from && index <= drag.to) return -drag.width
  if (index < drag.from && index >= drag.to) return drag.width
  return 0
}

/** Mouse or pen dragging of table headers along the x axis only; Escape cancels. Touch scrolls. */
export function useColumnDrag(drop: (from: number, to: number) => void) {
  const drag = ref<ColumnDrag | null>(null)
  let stop: (() => void) | undefined

  function start(e: PointerEvent, from: number) {
    const head = e.currentTarget as HTMLElement
    if (e.pointerType === 'touch' || e.button !== 0) return
    if ((e.target as HTMLElement).closest('button, [role="menu"]')) return
    stop?.()
    const spans = Array.from(
      head.parentElement!.querySelectorAll<HTMLElement>('[data-col]'),
      (el) => el.getBoundingClientRect(),
    )
    const startX = e.clientX
    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== e.pointerId) return
      const dx = ev.clientX - startX
      if (!drag.value && Math.abs(dx) < THRESHOLD) return
      ev.preventDefault()
      drag.value = dragTarget(spans, from, dx)
    }
    const up = (ev: PointerEvent) => {
      if (ev.pointerId !== e.pointerId) return
      const done = drag.value
      stop?.()
      if (done && done.from !== done.to) drop(done.from, done.to)
    }
    const key = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') stop?.()
    }
    const cancel = (ev: PointerEvent) => {
      if (ev.pointerId === e.pointerId) stop?.()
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
  onBeforeUnmount(() => stop?.())

  return { drag, start }
}

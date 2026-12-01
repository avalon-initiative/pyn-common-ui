import type { CommentOrder } from '../types/pull-request.types'

/** `items` (oldest first) listed in `order`; the first `pinned` items stay on top either way. */
export function inCommentOrder<T>(
  items: readonly T[],
  order: CommentOrder = 'oldest_first',
  pinned = 0,
): T[] {
  if (order === 'oldest_first') return [...items]
  return [...items.slice(0, pinned), ...items.slice(pinned).reverse()]
}

/**
 * Where a gap that sits before `items[at]` (oldest first) falls once `inCommentOrder` has run:
 * the display index it goes before, or `length` for the end.
 */
export function gapInCommentOrder(
  length: number,
  at: number,
  order: CommentOrder = 'oldest_first',
  pinned = 0,
): number {
  const p = Math.min(pinned, length)
  const i = Math.min(Math.max(at, p), length)
  return order === 'oldest_first' ? i : p + length - i
}

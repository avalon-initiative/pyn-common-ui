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

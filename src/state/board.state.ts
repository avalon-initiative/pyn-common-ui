import { translate } from './i18n.state'
import type { IssueStateReason } from '../types/issue.types'
import { parseIssueRef } from './issue.state'
import type { BoardCard, BoardIssueRef } from '../types/board.types'

export const MAX_BOARD_TITLE = 256
export const MAX_STATUS_NAME = 64

export const cardKey = (c: BoardCard) => `${c.owner}/${c.name}#${c.issue.number}`

export const cardRef = (c: BoardCard): BoardIssueRef => ({
  owner: c.owner,
  name: c.name,
  number: c.issue.number,
})

/** Where a drop at `y` lands among cards with these vertical middles. */
export function dropIndex(middles: number[], y: number): number {
  const at = middles.findIndex((m) => y < m)
  return at < 0 ? middles.length : at
}

/** The card a drop at `index` goes behind, ignoring the dragged one. */
export const cardBefore = (items: BoardCard[], index: number, dragged: string): BoardCard | null =>
  items
    .slice(0, index)
    .filter((c) => cardKey(c) !== dragged)
    .at(-1) ?? null

/** `repo#12` or `org/repo#12` of the organization `org`; null for anything else. */
export function parseBoardIssue(text: string, org: string): BoardIssueRef | null {
  const full = /^[\w.-]+#/.test(text.trim()) ? `${org}/${text.trim()}` : text
  const found = parseIssueRef(full, org, '')
  return found && found.name && found.owner.toLowerCase() === org.toLowerCase() ? found : null
}

/** The statuses in the order they have after `id` moves by `by` places. */
export function reordered(ids: number[], id: number, by: -1 | 1): number[] {
  const next = [...ids]
  const at = next.indexOf(id)
  const to = at + by
  if (at < 0 || to < 0 || to >= next.length) return next
  next.splice(at, 1)
  next.splice(to, 0, id)
  return next
}

/** What a closing status does, as shown on its column and in the status dialog. */
export function closesLabel(reason: IssueStateReason, t = translate): string {
  if (reason === 'not_planned') return t('board.closes.notPlanned')
  if (reason === 'duplicate') return t('board.closes.duplicate')
  return t('board.closes.completed')
}

import type {
  BoardViewFieldChoice,
  BoardViewSettings,
  BoardViewSort,
} from '../types/board-view.types'

/** `ids` with the one at `from` moved to `to`. */
export function movedIds(ids: string[], from: number, to: number): string[] {
  const next = ids.slice()
  next.splice(to, 0, ...next.splice(from, 1))
  return next
}

/** The sort for a picked key; the direction is kept while the key stays. */
export function sortFor(current: BoardViewSort | null, key: string): BoardViewSort | null {
  if (!key) return null
  return current?.key === key ? current : { key, direction: 'asc' }
}

/** The view with a field shown or hidden. */
export function withField(view: BoardViewSettings, key: string, shown: boolean): BoardViewSettings {
  const hidden = view.hidden.filter((k) => k !== key)
  return { ...view, hidden: shown ? hidden : [...hidden, key] }
}

export const fieldChoices = (fields: BoardViewFieldChoice[]) =>
  fields.map((f) => ({ value: f.key, label: f.name }))

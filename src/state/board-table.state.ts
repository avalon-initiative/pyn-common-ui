import type { InjectionKey } from 'vue'
import type {
  BoardField,
  BoardFieldOption,
  BoardTableGroup,
  BoardTableRow,
  BoardTableSort,
  BoardTableView,
} from '../types/board-table.types'

export const emptyView = (): BoardTableView => ({
  order: [],
  hidden: [],
  sort: null,
  group: null,
})

export const optionsOf = (field: BoardField, row: BoardTableRow): BoardFieldOption[] | undefined =>
  row.options?.[field.key] ?? field.options

export function valuesOf(field: BoardField, row: BoardTableRow): string[] {
  const value = row.values[field.key]
  if (value === undefined || value === null || value === '') return []
  return Array.isArray(value) ? value : [String(value)]
}

/** Options met so far, so a chosen one keeps its name when search results replace the options. */
export const seenOptions: InjectionKey<Map<string, BoardFieldOption>> = Symbol('seenOptions')

/** The chosen options; a value without an option, now or seen, stands for itself. */
export function chosenOptions(
  field: BoardField,
  row: BoardTableRow,
  seen = new Map<string, BoardFieldOption>(),
): BoardFieldOption[] {
  const key = (value: string) => JSON.stringify([field.key, value])
  for (const o of optionsOf(field, row) ?? []) seen.set(key(o.value), o)
  return valuesOf(field, row).map((v) => seen.get(key(v)) ?? { value: v, label: v })
}

export const cellText = (field: BoardField, row: BoardTableRow) =>
  chosenOptions(field, row)
    .map((o) => o.label)
    .join(', ')

/** Every field in view order, hidden ones included. */
export function orderedFields(fields: BoardField[], order: string[]): BoardField[] {
  const at = (key: string) => {
    const i = order.indexOf(key)
    return i < 0 ? order.length : i
  }
  return [...fields].sort((a, b) => at(a.key) - at(b.key))
}

export const shownFields = (fields: BoardField[], view: BoardTableView) =>
  orderedFields(fields, view.order).filter((f) => !view.hidden.includes(f.key))

/** The view's order after the shown column at `from` moves to `to`; hidden ones keep their place. */
export function moveColumn(
  fields: BoardField[],
  view: BoardTableView,
  from: number,
  to: number,
): string[] {
  const all = orderedFields(fields, view.order).map((f) => f.key)
  const shown = all.filter((k) => !view.hidden.includes(k))
  if (from < 0 || to < 0 || from >= shown.length || to >= shown.length) return all
  shown.splice(to, 0, ...shown.splice(from, 1))
  let next = 0
  return all.map((k) => (view.hidden.includes(k) ? k : shown[next++]!))
}

// Choices sort in the order their options are listed, which is the order of statuses and sprints.
function sortKey(field: BoardField | undefined, row: BoardTableRow): string | number | null {
  if (!field) return row.title
  const value = row.values[field.key]
  if (field.type === 'number') return typeof value === 'number' ? value : null
  if (field.type === 'single') {
    const index = optionsOf(field, row)?.findIndex((o) => o.value === value) ?? -1
    if (index >= 0) return index
  }
  return cellText(field, row) || null
}

/** Rows in sort order, empty values last in both directions; as given without a sort. */
export function sortRows(
  rows: BoardTableRow[],
  fields: BoardField[],
  sort: BoardTableSort | null,
): BoardTableRow[] {
  if (!sort) return rows
  const field = fields.find((f) => f.key === sort.key)
  if (!field && sort.key !== 'title') return rows
  const way = sort.direction === 'asc' ? 1 : -1
  return rows
    .map((row) => ({ row, key: sortKey(field, row) }))
    .sort((a, b) => {
      if (a.key === null || b.key === null) return Number(a.key === null) - Number(b.key === null)
      if (typeof a.key === 'number' && typeof b.key === 'number') return (a.key - b.key) * way
      return String(a.key).localeCompare(String(b.key), undefined, { numeric: true }) * way
    })
    .map((e) => e.row)
}

/** Groups in option order, the rows without a value last; empty groups are left out. */
export function groupRows(
  rows: BoardTableRow[],
  field: BoardField | undefined,
  none: string,
): BoardTableGroup[] {
  if (field?.type !== 'single') return [{ id: '', name: null, rows }]
  const groups = new Map<string, BoardTableGroup>()
  for (const o of field.options ?? []) groups.set(o.value, { id: o.value, name: o.label, rows: [] })
  const empty: BoardTableGroup = { id: '', name: none, rows: [] }
  for (const row of rows) {
    const value = valuesOf(field, row)[0]
    if (value === undefined) {
      empty.rows.push(row)
      continue
    }
    const group = groups.get(value) ?? {
      id: value,
      name: chosenOptions(field, row)[0]!.label,
      rows: [],
    }
    group.rows.push(row)
    groups.set(value, group)
  }
  return [...groups.values(), empty].filter((g) => g.rows.length)
}

/** The previous places with the new rows' data; newcomers go last, and `keep` stays even if gone. */
export function holdLayout(
  before: BoardTableGroup[],
  live: BoardTableGroup[],
  keep: string,
): BoardTableGroup[] {
  const fresh = new Map(live.flatMap((g) => g.rows).map((r) => [r.id, r]))
  const placed = new Set<string>()
  const groups = before.map((g) => ({
    ...g,
    name: live.find((l) => l.id === g.id)?.name ?? g.name,
    rows: g.rows.flatMap((old) => {
      const row = fresh.get(old.id) ?? (old.id === keep ? old : undefined)
      if (row) placed.add(row.id)
      return row ? [row] : []
    }),
  }))
  for (const g of live) {
    const added = g.rows.filter((r) => !placed.has(r.id))
    if (!added.length) continue
    const into = groups.find((k) => k.id === g.id)
    if (into) into.rows.push(...added)
    else groups.push({ ...g, rows: added })
  }
  return groups.filter((g) => g.rows.length)
}

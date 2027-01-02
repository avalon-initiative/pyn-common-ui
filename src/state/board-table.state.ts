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

/** The chosen options; a value without an option stands for itself. */
export function chosenOptions(field: BoardField, row: BoardTableRow): BoardFieldOption[] {
  const options = optionsOf(field, row) ?? []
  return valuesOf(field, row).map(
    (v) => options.find((o) => o.value === v) ?? { value: v, label: v },
  )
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

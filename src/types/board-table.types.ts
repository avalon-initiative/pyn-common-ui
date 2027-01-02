import type { IssueState, IssueStateReason } from './issue.types'

/** `single` and `multi` choose among options; `readonly` is never edited. */
export type BoardFieldType = 'single' | 'multi' | 'text' | 'number' | 'readonly'

export interface BoardFieldOption {
  value: string
  label: string
  /** `#rrggbb`; draws a coloured chip. */
  color?: string
  /** A person's avatar in the popover; initials of `name` stand in without `src`. */
  avatar?: { name: string; src?: string | null }
  /** Marks a team. */
  team?: boolean
}

/** A column of the table. The title column is built in and is not a field. */
export interface BoardField {
  /** Unique; `title` is taken. */
  key: string
  name: string
  type: BoardFieldType
  options?: BoardFieldOption[]
  /** Any CSS length. */
  width?: string
  /** A single choice that cannot be cleared. */
  required?: boolean
  /** Typing in the popover reports `searchOptions`, and the app passes the matches. */
  searchable?: boolean
}

/** One choice, several, free text, a number, or nothing. */
export type BoardFieldValue = string | string[] | number | null

export interface BoardTableRow {
  id: string
  number: number
  /** Names the issue in the side panel. */
  repo?: string
  title: string
  state: IssueState
  stateReason?: IssueStateReason | null
  canEdit?: boolean
  /** By field key. */
  values: Record<string, BoardFieldValue | undefined>
  /** This row's own choices, such as the labels of its repository; replaces the field's. */
  options?: Record<string, BoardFieldOption[]>
  /** Field keys, or `title`, with a write running. */
  pending?: string[]
  /** What the server refused, by field key or `title`. */
  errors?: Record<string, string>
}

export interface BoardTableSort {
  /** A field key, or `title`. */
  key: string
  direction: 'asc' | 'desc'
}

export interface BoardTableView {
  /** Field keys in column order; unlisted fields follow in the order given. */
  order: string[]
  hidden: string[]
  sort: BoardTableSort | null
  /** The key of a `single` field. */
  group: string | null
}

export interface BoardTableGroup {
  id: string
  /** Null when the table is not grouped. */
  name: string | null
  rows: BoardTableRow[]
}

export interface BoardTableEdit {
  id: string
  field: string
  value: BoardFieldValue
}

export interface BoardTableCellRef {
  id: string
  field: string
}

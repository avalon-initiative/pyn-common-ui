export type BoardViewLayout = 'table' | 'board' | 'roadmap'

export interface BoardViewTab {
  id: string
  name: string
  layout: BoardViewLayout
}

export interface BoardViewSort {
  /** A field key, or `title`. */
  key: string
  direction: 'asc' | 'desc'
}

/** What the View menu edits; the app owns the rest of a view (name, filter, column order). */
export interface BoardViewSettings {
  layout: BoardViewLayout
  /** A field key; null is no grouping. */
  group: string | null
  /** Null is the manual item order. */
  sort: BoardViewSort | null
  slice: string | null
  /** Keys of the fields the view hides. */
  hidden: string[]
}

export interface BoardViewFieldChoice {
  key: string
  name: string
  /** Offered under Group by. */
  groupable?: boolean
  /** Offered under Slice by. */
  sliceable?: boolean
  /** False keeps it out of Sort by. */
  sortable?: boolean
}

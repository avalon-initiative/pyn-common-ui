export interface FilterKey {
  /** The word typed before the colon. */
  key: string
  label: string
  /** Whether "No X" (`no:key`) is offered. */
  no?: boolean
  /** Whether "Has X" (`-no:key`) is offered. */
  has?: boolean
}

export interface FilterValue {
  /** What goes into the query; rolling words such as `@current` are values too. */
  value: string
  description?: string
  /** A label colour or any CSS colour, shown as a dot. */
  color?: string
}

export interface FilterSuggestion {
  kind: 'key' | 'none' | 'has' | 'exclude' | 'value'
  /** The text that replaces the token being typed. */
  insert: string
  /** Whether typing goes on in the same token. */
  more: boolean
  /** A key's label, or the value itself. */
  label: string
  description?: string
  color?: string
}

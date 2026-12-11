/** One column of `PynDataTable`; its cells come from the `cell-<key>` slot. */
export interface DataColumn {
  key: string
  /** Header text, repeated beside the value when rows stack. */
  label: string
  /** Keeps the header for screen readers only. */
  hideLabel?: boolean
  /** The row's title when stacked: full width, without its label. */
  primary?: boolean
  /** Takes only the width of its content. */
  shrink?: boolean
  align?: 'end'
  /** The header holds a control, so it stays visible when rows stack. */
  keepHead?: boolean
}

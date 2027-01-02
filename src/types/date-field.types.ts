import type { FieldProps } from './text-field.types'

export interface DateFieldProps extends FieldProps {
  /** The earliest day that can be chosen, `YYYY-MM-DD`. */
  min?: string
  /** The latest day that can be chosen, `YYYY-MM-DD`. */
  max?: string
  /** Today in the calendar; defaults to the current time. */
  now?: Date
}

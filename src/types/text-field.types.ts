/** Props shared by every labelled field: `PynTextField`, `PynTextArea` and `PynSelect`. */
export interface FieldProps {
  label: string
  /** Keeps the label for assistive technology only. */
  hideLabel?: boolean
  /** Muted text under the control. */
  help?: string
  /** Shown under the control in red; marks the control invalid. */
  error?: string
  disabled?: boolean
  /** Sets the native `required` and adds a `*` after the label. */
  required?: boolean
  /** Adds "(optional)" after the label. */
  optional?: boolean
  autocomplete?: string
  name?: string
  /** The control's id; generated when omitted. */
  id?: string
}

/** Props shared by `PynTextField` and `PynTextArea`. */
export interface TextFieldProps extends FieldProps {
  /** Most characters; shows a counter unless `counter` is false. */
  maxlength?: number
  counter?: boolean
  placeholder?: string
  /** Monospace text, for names and ids. */
  mono?: boolean
}

export type TextFieldType = 'text' | 'email' | 'url' | 'search' | 'password' | 'tel' | 'date'

/** One choice in `PynSelect`. */
export interface SelectOption {
  value: string
  label: string
  disabled?: boolean
}

export interface SelectProps extends FieldProps {
  options: SelectOption[]
  /** A first, unselectable choice shown while the value is empty. */
  placeholder?: string
}

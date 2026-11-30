export type PynButtonVariant = 'primary' | 'secondary' | 'danger'

export type PynButtonSize = 'md' | 'lg'

export interface PynButtonProps {
  label: string
  variant?: PynButtonVariant
  /** `lg` for calls to action on public pages. */
  size?: PynButtonSize
  /** Fills the width of its container. */
  block?: boolean
  disabled?: boolean
  /** Renders a link (`<a href>`) styled as the button; a disabled one renders a disabled button. */
  href?: string
}

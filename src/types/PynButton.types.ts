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
  /** The native button type; `submit` submits the enclosing form. Ignored for links. */
  type?: 'button' | 'submit'
  /** Renders a link (`<a href>`) styled as the button; a disabled one renders a disabled button. */
  href?: string
}

import icon from '../assets/logo/pyn-icon.svg'
import horizontalDark from '../assets/logo/pyn-logo-horizontal-dark.svg'
import horizontalLight from '../assets/logo/pyn-logo-horizontal-light.svg'
import stackedDark from '../assets/logo/pyn-logo-stacked-dark.svg'
import stackedLight from '../assets/logo/pyn-logo-stacked-light.svg'
import markSmall from '../assets/logo/pyn-mark-small.svg'
import mark from '../assets/logo/pyn-mark.svg'
import type { LogoLayout, LogoTone, LogoVariant } from '../types/logo.types'

export interface LogoSource {
  src: string
  /** Theme the image is for; unset when one image fits both. */
  tone?: 'light' | 'dark'
}

const full = {
  horizontal: { light: horizontalLight, dark: horizontalDark },
  stacked: { light: stackedLight, dark: stackedDark },
}

/** Images to draw: compact drops the wordmark for the simplified mark; `auto` full logos give one per theme. */
export function logoSources(
  variant: LogoVariant,
  layout: LogoLayout,
  tone: LogoTone,
  compact: boolean,
): LogoSource[] {
  if (variant === 'icon') return [{ src: icon }]
  if (compact) return [{ src: markSmall }]
  if (variant === 'mark') return [{ src: mark }]
  const set = full[layout]
  if (tone === 'auto')
    return [
      { src: set.light, tone: 'light' },
      { src: set.dark, tone: 'dark' },
    ]
  return [{ src: set[tone] }]
}

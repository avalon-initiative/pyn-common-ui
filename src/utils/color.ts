const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i

/** Normalizes `#rgb` or `#rrggbb` to `#rrggbb`; anything else is null. */
export function hexColor(value: string | undefined): string | null {
  if (!value || !HEX.test(value)) return null
  const h = value.slice(1)
  return `#${h.length === 3 ? [...h].map((c) => c + c).join('') : h}`.toLowerCase()
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** WCAG contrast ratio between two `#rrggbb` colours. */
export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

/** White or black text for a `#rrggbb` fill, whichever has the higher WCAG contrast. */
export function textOn(hex: string): '#ffffff' | '#000000' {
  return contrastRatio(hex, '#000000') >= contrastRatio(hex, '#ffffff') ? '#000000' : '#ffffff'
}

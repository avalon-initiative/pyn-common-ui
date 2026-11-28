const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i

/** Normalizes `#rgb` or `#rrggbb` to `#rrggbb`; anything else is null. */
export function hexColor(value: string | undefined): string | null {
  if (!value || !HEX.test(value)) return null
  const h = value.slice(1)
  return `#${h.length === 3 ? [...h].map((c) => c + c).join('') : h}`.toLowerCase()
}

/** White or black text for a `#rrggbb` fill, by perceived brightness (YIQ, threshold 186). */
export function textOn(hex: string): '#ffffff' | '#000000' {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
  return r * 0.299 + g * 0.587 + b * 0.114 > 186 ? '#000000' : '#ffffff'
}

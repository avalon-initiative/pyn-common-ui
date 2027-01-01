/** Where an item and the panel growing out of it sit; the panel overlaps the item by its 1px border. */
export interface FlyoutPosition {
  height: number
  /** The row keeps this while its link is lifted out. */
  width: number
  padding: number
  /** The panel is bottom-aligned with the item, for one near the foot of the window. */
  up: boolean
  link: Record<string, string>
  panel: Record<string, string>
}

export function flyoutPosition(
  item: { top: number; left: number; width: number; height: number; right: number },
  join: number,
  padding: number,
  panelHeight = 0,
  windowHeight = Infinity,
): FlyoutPosition {
  const extra = Math.max(0, join - item.right)
  const up = item.top + panelHeight > windowHeight && item.top + item.height >= panelHeight
  return {
    height: item.height,
    width: item.width,
    padding,
    up,
    link: {
      top: `${item.top}px`,
      left: `${item.left}px`,
      width: `${item.width + extra}px`,
      height: `${item.height}px`,
      paddingRight: `${padding + extra}px`,
      '--pyn-flyout-extra': `${extra}px`,
    },
    panel: {
      left: `${item.left + item.width + extra - 1}px`,
      top: `${up ? item.top + item.height - panelHeight : item.top}px`,
      ...(up || windowHeight === Infinity ? {} : { maxHeight: `${windowHeight - item.top - 8}px` }),
    },
  }
}

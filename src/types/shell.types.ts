import type { NavItem } from '../state/shell.state'

export interface MenuItem {
  id: string
  label: string
  /** Internal link; without it the item is a button that emits its id. */
  href?: string
  /** Marks the current option of a choice item. */
  checked?: boolean
  /** Stays focusable and does nothing when picked; not for links. */
  disabled?: boolean
  separator?: boolean
  /** A non-interactive group label inside the menu. */
  heading?: boolean
  /** A non-interactive muted line, such as an empty list. */
  note?: boolean
  /** `PynIcon` name shown before the label, in place of the check mark. */
  icon?: string
  /** `PynIcon` name shown between the check mark and the label. */
  mark?: string
  /** `#rrggbb`; a dot before the label. */
  color?: string
  /** A small avatar shown before the label in place of `icon`; initials of `name` stand in without `src`. */
  avatar?: { name: string; src?: string | null }
}

/** A titled run of side navigation items; the heading is omitted for an untitled group. */
export interface NavGroup {
  id: string
  heading?: string
  items: NavItem[]
  /** Puts a search field above the list (`PynContextSidebar`). */
  searchable?: boolean
}

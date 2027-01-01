import type { NavItem } from './shell.state'
import type { NavGroup } from '../types/shell.types'
import type { SettingsSection } from '../types/tabs.types'
import { groupSections } from './tabs.state'

export const hasBadge = (item: NavItem): boolean =>
  item.badge !== undefined && item.badge !== '' && item.badge !== 0

/** Settings sections as sidebar groups, so settings can replace the contextual sidebar. */
export function sectionGroups(sections: SettingsSection[]): NavGroup[] {
  return groupSections(sections).map((g, i) => ({
    id: `g${i}`,
    heading: g.label,
    items: g.sections,
  }))
}

/** The items whose label contains the query; an empty query keeps them all. */
export function filterNavItems(items: NavItem[], query: string): NavItem[] {
  const q = query.trim().toLowerCase()
  return q ? items.filter((i) => i.label.toLowerCase().includes(q)) : items
}

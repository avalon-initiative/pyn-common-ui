import type { FilterListControl } from '../types/filter-list.types'
import type { AccessTab } from '../types/team.types'
import { pluralize } from '../utils/plural'

export const accessCounts = (people: number, teams: number): string =>
  `${pluralize(people, 'person', 'people')} and ${pluralize(teams, 'team')}`

/** What the access list holds, for its count header; mixed or unknown rows are named as both. */
export function accessNoun(
  rows: { kind: 'person' | 'team' }[],
  count: number,
  type: string,
): [string, string] {
  const complete = rows.length === count && count > 0
  if (type === 'team' || (complete && rows.every((r) => r.kind === 'team')))
    return ['team', 'teams']
  if (type === 'person' || (complete && rows.every((r) => r.kind === 'person')))
    return ['person', 'people']
  return ['person or team', 'people and teams']
}

export const ACCESS_TABS: { id: AccessTab; label: string }[] = [
  { id: 'direct', label: 'Direct access' },
  { id: 'organization', label: 'Organization access' },
]

export const accessControls = (
  roles: string[],
  type = 'all',
  role = 'all',
): FilterListControl[] => [
  {
    id: 'type',
    label: 'Type',
    value: type,
    options: [
      { value: 'all', label: 'Type: All' },
      { value: 'person', label: 'Type: People' },
      { value: 'team', label: 'Type: Teams' },
    ],
  },
  {
    id: 'role',
    label: 'Role',
    value: role,
    options: [
      { value: 'all', label: 'Role: All' },
      ...roles.map((r) => ({ value: r, label: `Role: ${r}` })),
    ],
  },
]

export const accessEmpty = (
  tab: AccessTab,
  organization = true,
): { title: string; description: string } =>
  !organization
    ? {
        title: 'No people have direct access to this repository',
        description: 'People you add will appear here with their role.',
      }
    : tab === 'direct'
      ? {
          title: 'No people or teams have direct access to this repository',
          description: 'People and teams you add will appear here with their role.',
        }
      : {
          title: 'No people or teams have organization-based access to this repository',
          description:
            'Assigned people and teams appear here once an organization owner grants them access.',
        }

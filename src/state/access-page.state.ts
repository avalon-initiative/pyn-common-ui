import type { FilterListControl } from '../types/filter-list.types'
import type { AccessTab } from '../types/team.types'
import { pluralize } from '../utils/plural'

export const accessCounts = (people: number, teams: number): string =>
  `${pluralize(people, 'person', 'people')} and ${pluralize(teams, 'team')}`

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

import type { BoardField, BoardTableRow } from '../types/board-table.types'
import type { RoadmapSprint } from '../types/board-roadmap.types'

export const tableFields: BoardField[] = [
  { key: 'repo', name: 'Repository', type: 'readonly' },
  {
    key: 'assignees',
    name: 'Assignees',
    type: 'multi',
    options: [
      { value: 'user:avery', label: 'avery', avatar: { name: 'avery' } },
      { value: 'user:blake', label: 'blake', avatar: { name: 'blake' } },
      { value: 'team:platform', label: 'Platform', team: true },
    ],
  },
  {
    key: 'status',
    name: 'Status',
    type: 'single',
    options: [
      { value: '1', label: 'To Do', color: '#4493f8' },
      { value: '2', label: 'In Progress', color: '#d29922' },
      { value: '3', label: 'Done', color: '#3fb950' },
    ],
  },
  {
    key: 'sprint',
    name: 'Sprint',
    type: 'single',
    options: [
      { value: '1', label: 'Sprint 1' },
      { value: '2', label: 'Sprint 2' },
    ],
  },
  {
    key: 'labels',
    name: 'Labels',
    type: 'multi',
    width: '13rem',
    options: [
      { value: 'bug', label: 'bug', color: '#f85149' },
      { value: 'ui', label: 'ui', color: '#d2a8ff' },
      { value: 'docs', label: 'docs', color: '#58a6ff' },
    ],
  },
  {
    key: 'milestone',
    name: 'Milestone',
    type: 'single',
    options: [{ value: '1', label: '0.5.0' }],
  },
  { key: 'estimate', name: 'Estimate', type: 'number', width: '6rem' },
  { key: 'notes', name: 'Notes', type: 'text', width: '11rem' },
]

const row = (
  number: number,
  title: string,
  values: BoardTableRow['values'],
  extra: Partial<BoardTableRow> = {},
): BoardTableRow => ({
  id: `web#${number}`,
  number,
  repo: 'web',
  title,
  state: 'open',
  canEdit: true,
  values: { repo: 'web', ...values },
  ...extra,
})

export const tableRows: BoardTableRow[] = [
  row(12, 'Rate limit sign-in attempts', {
    assignees: ['user:avery', 'team:platform'],
    status: '2',
    sprint: '1',
    labels: ['bug'],
    milestone: '1',
    estimate: 3,
    notes: 'Behind a flag',
  }),
  row(14, 'Lock badge overlaps long file names in the file tree of a large repository', {
    assignees: ['user:blake'],
    status: '1',
    sprint: '1',
    labels: ['bug', 'ui'],
    estimate: 1,
  }),
  row(
    21,
    'Audit log export as CSV',
    { status: '3', sprint: '2', labels: ['docs'], milestone: '1' },
    { state: 'closed', stateReason: 'completed' },
  ),
  row(23, 'Saved searches', {}, { canEdit: false }),
]

export const roadmapSprints: RoadmapSprint[] = [
  { number: 1, title: 'Sprint 1', startsOn: '2027-01-02', endsOn: '2027-01-15' },
  { number: 2, title: 'Sprint 2', startsOn: '2027-01-16', endsOn: '2027-01-29' },
  { number: 3, title: 'Sprint 3', startsOn: '2027-01-30', endsOn: '2027-02-12' },
]

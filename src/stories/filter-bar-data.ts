import type { FilterKey, FilterValue } from '../types/filter-bar.types'

export const filterKeys: FilterKey[] = [
  { key: 'status', label: 'Status', no: true, has: true },
  { key: 'assignee', label: 'Assignee', no: true, has: true },
  { key: 'label', label: 'Label', no: true, has: true },
  { key: 'sprint', label: 'Sprint', no: true, has: true },
  { key: 'is', label: 'State' },
]

export const filterValues: Record<string, FilterValue[]> = {
  status: [
    { value: 'To Do', color: '#1f6feb', description: 'Not started' },
    { value: 'In Progress', color: '#9e6a03', description: 'Being worked on' },
    { value: 'Done', color: '#8250df', description: 'Finished' },
  ],
  assignee: [{ value: '@me', description: 'You' }, { value: 'avery' }, { value: 'blake' }],
  label: [
    { value: 'bug', color: 'd73a4a' },
    { value: 'good first issue', color: '7057ff' },
  ],
  sprint: [
    { value: '@current', description: 'The running sprint' },
    { value: '@next', description: 'The sprint after it' },
    { value: '@previous', description: 'The last completed sprint' },
    { value: 'Sprint 3' },
  ],
  is: [{ value: 'open' }, { value: 'closed' }],
}

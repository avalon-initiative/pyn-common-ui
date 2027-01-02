import { issueList, issueTeams } from './issue-data'
import type { Board, BoardCard, BoardColumnData, BoardSettings } from '../types/board.types'
import type { Sprint } from '../types/sprint.types'

export const board: Board = {
  number: 1,
  title: 'Web release',
  description: 'What the next web release holds.',
  scope: 'teams',
  team: issueTeams[0],
  href: '#board-1',
  statuses: [
    { id: 1, name: 'To Do' },
    { id: 2, name: 'In Progress' },
    { id: 3, name: 'Done', closesAs: 'completed' },
  ],
}

export const boards: Board[] = [
  board,
  {
    number: 2,
    title: 'Roadmap',
    description: '',
    scope: 'organization',
    team: null,
    statuses: [],
    href: '#board-2',
  },
]

const card = (at: number, status: number | null): BoardCard => ({
  owner: 'acme',
  name: 'web',
  issue: issueList[at]!,
  status,
})

export const columns: BoardColumnData[] = [
  { status: null, items: [card(0, null)], count: 1 },
  { status: 1, items: [card(1, 1)], count: 31, hasMore: true },
  { status: 2, items: [], count: 0 },
]

export const boardSettings: BoardSettings = {
  moveChangesState: true,
  reopenRestoresStatus: false,
}

export const sprints: Sprint[] = [
  {
    number: 1,
    title: 'Sprint 1',
    startsOn: '2026-12-07',
    endsOn: '2026-12-20',
    state: 'completed',
    issues: { open: 2, closed: 9, hidden: null },
  },
  {
    number: 2,
    title: 'Sprint 2',
    startsOn: '2026-12-21',
    endsOn: '2027-01-03',
    state: 'running',
    issues: { open: 4, closed: 3, hidden: 2 },
  },
  {
    number: 3,
    title: 'Sprint 3',
    startsOn: '2027-01-04',
    endsOn: '2027-01-17',
    state: 'planned',
    issues: { open: 0, closed: 0, hidden: null },
  },
]

export const sprintColumns: BoardColumnData[] = columns.map((c) => ({
  ...c,
  items: c.items.map((i) => ({ ...i, sprint: 2 })),
}))

export const sprintNow = new Date(2026, 11, 29)

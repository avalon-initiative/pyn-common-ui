import { issueList, issueTeams } from './issue-data'
import type { Board, BoardCard, BoardColumnData, BoardSettings } from '../types/board.types'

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

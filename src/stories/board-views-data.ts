import type {
  BoardViewFieldChoice,
  BoardViewSettings,
  BoardViewTab,
} from '../types/board-view.types'

export const boardViews: BoardViewTab[] = [
  { id: 'backlog', name: 'Backlog', layout: 'table' },
  { id: 'sprint', name: 'Current sprint', layout: 'board' },
  { id: 'roadmap', name: 'Roadmap', layout: 'roadmap' },
  { id: 'mine', name: 'My items', layout: 'table' },
]

export const viewSettings: BoardViewSettings = {
  layout: 'table',
  group: null,
  sort: null,
  slice: null,
  hidden: ['milestone'],
}

export const viewFields: BoardViewFieldChoice[] = [
  { key: 'status', name: 'Status', groupable: true },
  { key: 'assignee', name: 'Assignees', groupable: true, sliceable: true },
  { key: 'sprint', name: 'Sprint', groupable: true, sliceable: true },
  { key: 'priority', name: 'Priority', groupable: true, sliceable: true },
  { key: 'estimate', name: 'Estimate' },
  { key: 'milestone', name: 'Milestone' },
]

import type { IssueLabel, IssueSummary } from '../types/issue.types'

export const issueLabels: IssueLabel[] = [
  { id: 1, name: 'bug', color: '#d73a4a', description: 'Something does not work' },
  { id: 2, name: 'enhancement', color: '#a2eeef', description: 'New feature or request' },
  { id: 3, name: 'blocked', color: '#000000' },
  { id: 4, name: 'docs', color: '#ffffff', description: 'Documentation only' },
]
const [bug, enhancement, blocked, docs] = issueLabels as [
  IssueLabel,
  IssueLabel,
  IssueLabel,
  IssueLabel,
]

const sam = { user: 'sam', display_name: 'Sam Rivera' }
const jamie = { user: 'jamie' }
const alex = { user: 'alex' }
const kim = { user: 'kim' }

const base = {
  state: 'open' as const,
  visibility: 'public',
  labels: [],
  author: sam,
  commentCount: 0,
  createdAt: '2026-06-01T10:00:00Z',
  updatedAt: '2026-06-02T10:00:00Z',
}

export const issueList: IssueSummary[] = [
  {
    ...base,
    number: 51,
    title: 'Drawbridge texture is missing after a merge',
    labels: [bug, blocked],
    assignees: [jamie, alex, sam, kim],
    commentCount: 4,
    href: '#51',
  },
  {
    ...base,
    number: 48,
    title: 'Plan the lighting pass for the keep',
    visibility: 'internal',
    labels: [enhancement],
    author: jamie,
    assignees: [sam],
    commentCount: 1,
    href: '#48',
  },
  { ...base, number: 40, title: 'Explain how to lock a level file', labels: [docs], href: '#40' },
  {
    ...base,
    number: 33,
    title: 'Crash when the moat shader compiles',
    state: 'closed',
    stateReason: 'completed',
    closedAt: '2026-06-03T10:00:00Z',
    labels: [bug],
    commentCount: 2,
    href: '#33',
  },
  {
    ...base,
    number: 29,
    title: 'Support a second castle',
    state: 'closed',
    stateReason: 'not_planned',
    closedAt: '2026-06-02T10:00:00Z',
    author: alex,
    href: '#29',
  },
]

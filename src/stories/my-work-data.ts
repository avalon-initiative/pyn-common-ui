import { heldLocks, now } from './dashboard-data'
import { issueList, issueTeams } from './issue-data'
import { pullList } from './pull-request-data'
import type { MyIssueItem, MyPullItem } from '../types/dashboard.types'

const repos = [
  { owner: 'avalon', name: 'game-assets' },
  { owner: 'avalon', name: 'engine' },
  { owner: 'a-rather-long-organization-name', name: 'an-equally-long-repository-name' },
]

export const myIssues: MyIssueItem[] = issueList.slice(0, 3).map((issue, i) => ({
  ...repos[i % repos.length],
  issue: { ...issue, state: 'open', stateReason: null },
}))

export const myTeamIssues: MyIssueItem[] = issueList.slice(0, 2).map((issue, i) => ({
  ...repos[i % repos.length],
  issue: {
    ...issue,
    number: issue.number + 100,
    state: 'open',
    stateReason: null,
    assignees: [],
    teamAssignees: issueTeams.slice(0, i ? 3 : 1),
  },
}))

export const myPulls: MyPullItem[] = pullList.slice(0, 3).map((pull, i) => ({
  ...repos[i % repos.length],
  pull,
}))

export { heldLocks, now }

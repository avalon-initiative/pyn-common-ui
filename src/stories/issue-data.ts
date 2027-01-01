import type {
  Issue,
  IssueLabel,
  IssueSummary,
  IssueTeam,
  IssueTimelineEntry,
  Milestone,
  SubIssue,
} from '../types/issue.types'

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

/** Shares its number with a repository milestone. */
export const orgMilestone: Milestone = {
  number: 3,
  scope: 'organization',
  title: 'Launch across every repository',
  description: '',
  state: 'open',
  dueOn: null,
  openCount: 1,
  closedCount: 3,
  href: '#org-milestone-3',
}

export const milestones: Milestone[] = [
  {
    number: 3,
    title: 'Vertical slice',
    description: 'Everything the first playable build needs.',
    state: 'open',
    dueOn: '2026-12-01',
    openCount: 3,
    closedCount: 5,
    href: '#milestone-3',
  },
  {
    number: 2,
    title: 'Art pass',
    description: '',
    state: 'open',
    dueOn: '2026-01-15',
    openCount: 1,
    closedCount: 0,
  },
  {
    number: 1,
    title: 'Prototype',
    description: 'A walkable keep.',
    state: 'closed',
    openCount: 0,
    closedCount: 7,
  },
]

const here = { owner: 'acme', name: 'castle-quest' }

export const subIssues: SubIssue[] = [
  { ...here, number: 40, title: 'Explain how to lock a level file', state: 'open', type: 'task' },
  {
    ...here,
    number: 33,
    title: 'Crash when the moat shader compiles',
    state: 'closed',
    stateReason: 'completed',
    type: 'bug',
    href: '#33',
  },
  {
    owner: 'acme',
    name: 'engine',
    number: 7,
    title: 'Support texture streaming',
    state: 'open',
    href: '#engine-7',
  },
]

export const issueTeams: IssueTeam[] = [
  { slug: 'art', name: 'Art', href: '#team-art' },
  { slug: 'level-design', name: 'Level Design', href: '#team-level-design' },
  { slug: 'tools', name: 'Tools and Pipeline Engineering', href: '#team-tools' },
]

export const teamEvents: IssueTimelineEntry[] = [
  {
    id: 't1',
    kind: 'team_assigned',
    actor: sam,
    at: '2026-06-01T17:00:00Z',
    to: 'art',
    visibility: 'internal',
  },
  {
    id: 't2',
    kind: 'team_unassigned',
    actor: sam,
    at: '2026-06-01T18:00:00Z',
    from: 'art',
    visibility: 'internal',
  },
]

export const issueList: IssueSummary[] = [
  {
    ...base,
    number: 51,
    title: 'Drawbridge texture is missing after a merge',
    type: 'bug',
    labels: [bug, blocked],
    assignees: [jamie, alex, sam, kim],
    commentCount: 4,
    milestone: milestones[0],
    href: '#51',
  },
  {
    ...base,
    number: 48,
    title: 'Plan the lighting pass for the keep',
    type: 'epic',
    visibility: 'internal',
    labels: [enhancement],
    author: jamie,
    assignees: [sam],
    commentCount: 1,
    href: '#48',
  },
  {
    ...base,
    number: 40,
    title: 'Explain how to lock a level file',
    type: 'task',
    labels: [docs],
    href: '#40',
  },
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

export const issue: Issue = {
  ...issueList[0]!,
  commentCount: 2,
  parent: { ...here, number: 48, title: 'Plan the lighting pass for the keep', href: '#48' },
  body: 'The drawbridge renders **grey** after merging the lighting branch.',
}

export const issueTimeline: IssueTimelineEntry[] = [
  { id: 'e1', kind: 'labeled', actor: sam, at: '2026-06-01T11:00:00Z', label: bug },
  { id: 'e2', kind: 'assigned', actor: sam, at: '2026-06-01T11:05:00Z', assignee: jamie },
  {
    id: 'c1',
    author: jamie,
    body: 'Reproduced on the main branch.',
    createdAt: '2026-06-01T12:00:00Z',
    editedAt: '2026-06-01T12:10:00Z',
    visibility: 'public',
  },
  {
    id: 'c2',
    author: sam,
    body: 'The source file holds a client name, keep this one here.',
    createdAt: '2026-06-01T13:00:00Z',
    visibility: 'internal',
  },
  {
    id: 'e3',
    kind: 'retitled',
    actor: jamie,
    at: '2026-06-01T14:00:00Z',
    from: 'Texture missing',
    to: 'Drawbridge texture is missing after a merge',
  },
  { id: 'e4', kind: 'closed', actor: sam, at: '2026-06-01T15:00:00Z', reason: 'completed' },
  { id: 'e5', kind: 'reopened', actor: alex, at: '2026-06-01T16:00:00Z' },
]

const line = { actor: sam, at: '2026-06-01T17:00:00Z' }
export const changeEvents: IssueTimelineEntry[] = [
  { ...line, id: 'u1', kind: 'unlabeled', label: blocked },
  { ...line, id: 'u2', kind: 'unassigned', assignee: jamie },
  { ...line, id: 'u3', kind: 'unassigned', assignee: sam },
  { ...line, id: 'u4', kind: 'retyped', from: 'task', to: 'bug' },
  {
    ...line,
    id: 'u5',
    kind: 'visibility_changed',
    from: 'public',
    to: 'internal',
    visibility: 'internal',
  },
  {
    ...line,
    id: 'u6',
    kind: 'visibility_changed',
    from: 'internal',
    to: 'public',
    visibility: 'internal',
  },
  { ...line, id: 'u7', kind: 'milestoned', to: 'Vertical slice' },
  { ...line, id: 'u8', kind: 'demilestoned', from: 'Art pass' },
  { ...line, id: 'u9', kind: 'comment_deleted' },
  { ...line, id: 'u10', kind: 'body_edited' },
  { ...line, id: 'u11', kind: 'closed', reason: 'duplicate' },
]

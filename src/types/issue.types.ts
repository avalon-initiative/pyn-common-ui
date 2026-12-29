import type { PublicIdentity } from './profile.types'

// Provisional: issues are server issue pyn#693 and not built yet.

export type IssueState = 'open' | 'closed'

export type IssueStateReason = 'completed' | 'not_planned'

export interface IssueLabel {
  id: number
  name: string
  /** `#rrggbb`. */
  color: string
  description?: string | null
}

/** The built-in work item types. */
export type IssueType = 'epic' | 'issue' | 'task' | 'bug'

/** What the label form reports. */
export interface NewLabel {
  name: string
  /** `#rrggbb`. */
  color: string
  description: string
}

export interface IssueSummary {
  /** Issues are numbered apart from pull requests: `#N` here, `!N` there. */
  number: number
  title: string
  /** An `IssueType` or one a newer server added; absent means `issue`. */
  type?: string
  state: IssueState
  stateReason?: IssueStateReason | null
  /** Anything but `public` is visible to the team only. */
  visibility: string
  labels: IssueLabel[]
  author: PublicIdentity
  assignees?: PublicIdentity[]
  milestone?: MilestoneRef | null
  /** Comments the viewer may see. */
  commentCount: number
  createdAt: string
  updatedAt: string
  closedAt?: string | null
  /** Opens the issue; the list rows link here. */
  href?: string
}

export interface Issue extends IssueSummary {
  /** Markdown; empty without a description. */
  body: string
  /** The issue this is a sub-issue of; omitted when the viewer may not see it. */
  parent?: IssueLink | null
}

/** An issue in this or another repository. */
export interface IssueRef {
  owner: string
  /** Repository name. */
  name: string
  number: number
}

export interface IssueLink extends IssueRef {
  title: string
  href?: string
}

export interface SubIssue extends IssueLink {
  type?: string
  state: IssueState
  stateReason?: IssueStateReason | null
}

/** A move reported by the sub-issues panel: `issue` goes right after `after`, or first. */
export interface SubIssueMove {
  issue: IssueRef
  after: IssueRef | null
}

export interface MilestoneRef {
  /** Milestones have their own sequence in each repository. */
  number: number
  title: string
  href?: string
}

export interface Milestone extends MilestoneRef {
  /** Plain text; empty without one. */
  description: string
  state: IssueState
  /** `YYYY-MM-DD`. */
  dueOn?: string | null
  /** Issues the viewer may see. */
  openCount: number
  closedCount: number
}

/** What the milestone form reports. */
export interface NewMilestone {
  title: string
  description: string
  dueOn: string | null
}

export interface IssueComment {
  id: string
  author: PublicIdentity
  body: string
  createdAt: string
  editedAt?: string | null
  /** Anything but `public` is visible to the team only. */
  visibility: string
}

export type IssueEventKind = 'labeled' | 'assigned' | 'closed' | 'reopened' | 'retitled'

export interface IssueEvent {
  id: string
  /** An `IssueEventKind`; entries of other kinds are not shown. */
  kind: string
  actor: PublicIdentity
  at: string
  /** Of a `labeled` event. */
  label?: IssueLabel
  /** Of an `assigned` event. */
  assignee?: PublicIdentity
  /** Of a `closed` event. */
  reason?: IssueStateReason | null
  /** The old and new titles of a `retitled` event. */
  from?: string
  to?: string
}

/** A comment has no `kind`. */
export type IssueTimelineEntry = IssueComment | IssueEvent

export interface NewIssue {
  title: string
  body: string
  /** Omitted when no types are offered. */
  type?: string
}

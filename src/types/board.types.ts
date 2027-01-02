import type { IssueStateReason, IssueSummary, IssueTeam } from './issue.types'

/** A status a board's team defined. */
export interface BoardStatus {
  id: number
  name: string
  /** Moving an issue here closes it with this reason; absent or null closes nothing. */
  closesAs?: IssueStateReason | null
}

/** Only the fields that changed. */
export interface BoardEdit {
  title?: string
  description?: string
}

/** The organization's board automations. */
export interface BoardSettings {
  moveChangesState: boolean
  reopenRestoresStatus: boolean
}

export interface Board {
  /** Unique within the organization. */
  number: number
  title: string
  description: string
  /** `teams` for a team's board, even once the team is deleted. */
  scope: 'organization' | 'teams'
  team?: IssueTeam | null
  /** In the board's order. */
  statuses: BoardStatus[]
  /** Opens the board; the list rows link here. */
  href?: string
}

/** A board as a team's page lists it. */
export interface TeamBoard extends Board {
  runningSprint?: { number: number; title: string } | null
}

export interface NewBoard {
  title: string
  description: string
  /** The slug of the owning team; null for an organization board. */
  team: string | null
}

/** An issue of one of the organization's repositories. */
export interface BoardIssueRef {
  owner: string
  /** Repository name. */
  name: string
  number: number
}

export interface BoardCard {
  owner: string
  name: string
  issue: IssueSummary
  /** A status id of the board; null for none. */
  status: number | null
  /** The number of the planned or running sprint it is in on this board. */
  sprint?: number | null
  /** Only in a completed sprint: it was open then and carried over. */
  carriedOver?: boolean
}

export interface BoardColumnData {
  /** A status id; null for "No status". */
  status: number | null
  items: BoardCard[]
  /** Every issue with this status, across pages. */
  count: number
  hasMore?: boolean
  loading?: boolean
  loadingMore?: boolean
  error?: string
}

export interface BoardMove extends BoardIssueRef {
  from: number | null
  status: number | null
  /** Where it was dropped on a reorderable board: behind this card, or null for the start. */
  after?: BoardIssueRef | null
}

/** A new place within its column: behind `after`, or null for the start. */
export interface BoardReorder extends BoardIssueRef {
  status: number | null
  after: BoardIssueRef | null
}

export interface BoardAdd extends BoardIssueRef {
  status: number | null
  /** Present only when a sprint could be chosen; null for the backlog. */
  sprint?: number | null
}

export type SprintState = 'planned' | 'running' | 'completed'

export interface SprintIssues {
  /** Open ones the viewer can read; in a completed sprint, those carried over. */
  open: number
  closed: number
  /** How many the viewer cannot read; null or absent on a team's board. */
  hidden?: number | null
}

export interface Sprint {
  /** Unique on the board. */
  number: number
  title: string
  /** The first and last planned days, `YYYY-MM-DD`. */
  startsOn: string
  endsOn: string
  state: SprintState
  issues: SprintIssues
}

/** What the board shows: `current` is the running sprint, `backlog` the issues in no planned or running one. */
export type SprintFilter = 'all' | 'current' | 'backlog' | number

export interface SprintDraft {
  title: string
  startsOn: string
  endsOn: string
}

/** The sprint's number and only the fields that changed. */
export type SprintEdit = { number: number } & Partial<SprintDraft>

/** A sprint being completed or deleted; `moveTo` takes its open issues, null only for a completed one.
 * `{ new }` is a sprint to create first, offered only where that is enabled. */
export interface SprintEnd {
  number: number
  moveTo: number | 'backlog' | { new: SprintDraft } | null
}

export type SprintAction = 'create' | 'edit' | 'start' | 'complete' | 'delete'

/** Open issues in a sprint's finished columns, as counts by status name or a ready sentence. */
export type SprintWarning = { sprint: number } & (
  { counts: { status: string; count: number }[]; text?: never } | { text: string; counts?: never }
)

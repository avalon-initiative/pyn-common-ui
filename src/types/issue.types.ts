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

export interface IssueSummary {
  /** One sequence with pull requests. */
  number: number
  title: string
  state: IssueState
  stateReason?: IssueStateReason | null
  /** Anything but `public` is visible to the team only. */
  visibility: string
  labels: IssueLabel[]
  author: PublicIdentity
  /** May be withheld from people outside the team. */
  assignees?: PublicIdentity[]
  /** Comments the viewer may see. */
  commentCount: number
  createdAt: string
  updatedAt: string
  closedAt?: string | null
  /** Opens the issue; the list rows link here. */
  href?: string
}

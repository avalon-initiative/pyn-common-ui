import type { OwnerFreeze } from './org.types'
import type { Limits, OwnerLimits } from './usage.types'

/** An owner as the Owners page shows it: its limits and freeze state. */
export interface AdminOwner {
  /** The user or organization name. */
  owner: string
  limits: OwnerLimits
  freeze: OwnerFreeze
}

/** A limit the page can change. */
export type LimitKey = keyof Limits

/** Body of the server's set-limits call: a number sets a limit, `null` returns it to the server default. */
export type SetOwnerLimitsRequest = Partial<Record<LimitKey, number | null>>

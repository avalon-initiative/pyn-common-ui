import type { Mode } from './lock.types'

/** A heading level for components that render their own heading. */
export type PublicHeadingLevel = 1 | 2 | 3 | 4

export interface SiteFooterLink {
  label: string
  href: string
}

/** A titled group of links in `PynSiteFooter`. */
export interface SiteFooterColumn {
  title: string
  links: SiteFooterLink[]
}

/** One choice in `PynSegmentedControl`. */
export interface SegmentOption {
  value: string
  label: string
  /** Short extra text after the label, such as a saving. */
  note?: string
}

/** Text for `PynPrice`; values are display strings, already formatted. */
export interface PlanPrice {
  amount: string
  unit?: string
  /** Struck-through regular price shown before an offer amount. */
  regular?: string
  note?: string
}

export type PlanTagTone = 'featured' | 'offer'

export interface PlanTag {
  label: string
  /** Defaults to `featured`. */
  tone?: PlanTagTone
}

/** The plan card's call to action: a link with `href`, otherwise a button that emits `action`. */
export interface PlanAction {
  label: string
  href?: string
  primary?: boolean
  /** Shown as a disabled button, such as the viewer's current plan. */
  disabled?: boolean
}

/** `unavailable` keeps the plan and its features but hides the price, offer and tag. */
export type PlanCardState = 'ready' | 'loading' | 'unavailable'

export interface ComparisonColumn {
  id: string
  label: string
  /** Second line under the column label. */
  detail?: string
  featured?: boolean
}

/** `true` is included, `false` not included, a string is shown as text. */
export type ComparisonValue = boolean | string

export interface ComparisonRow {
  label: string
  /** Keyed by column id; a missing value leaves the cell empty. */
  values: Record<string, ComparisonValue>
}

export interface ComparisonGroup {
  label: string
  rows: ComparisonRow[]
}

export interface FaqItem {
  question: string
  answer: string
  /** Stable key and the `answer` slot's selector; defaults to the question. */
  id?: string
}

/** A path in `PynModeExplainer`; `lockedBy` marks an exclusive path someone holds. */
export interface ModePath {
  path: string
  mode: Mode
  lockedBy?: string
}

export interface FeatureItem {
  title: string
  body: string
  /** A `PynIcon` name. */
  icon?: string
  /** Not built yet: the card carries the grid's `laterLabel`. */
  later?: boolean
}

export interface WorkflowStep {
  title: string
  body?: string
  /** Lines for its `PynCommandBlock`; a `#` line is a comment. */
  lines: string[]
}

/** A column of the roadmap; a `Sprint` fits. One without both dates has none. */
export interface RoadmapSprint {
  /** A row is in the sprint when its sprint value is this number, as text. */
  number: number
  title: string
  /** The first and last planned days, `YYYY-MM-DD`. */
  startsOn?: string | null
  endsOn?: string | null
}

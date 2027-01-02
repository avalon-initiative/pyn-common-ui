import type { RoadmapSprint } from '../types/board-roadmap.types'

const DAY = 86_400_000
const dayOf = (iso: string) => Math.round(Date.parse(iso) / DAY)

/** A stretch of the timeline, in percent of its width. */
export interface RoadmapSpan {
  left: number
  width: number
}

export interface RoadmapColumn extends RoadmapSpan {
  number: number
  title: string
  startsOn: string
  endsOn: string
}

/** One heading, shared by sprints that start too close together for their own. */
export interface RoadmapHeading extends RoadmapSpan {
  sprints: RoadmapColumn[]
}

export interface RoadmapTimeline {
  columns: RoadmapColumn[]
  headings: RoadmapHeading[]
  /** The timeline's least width. */
  rem: number
  /** The middle of today, or null when it is outside the sprints. */
  today: number | null
  /** Where the view starts: today, or the end of the timeline nearest to it. */
  focus: number
}

// The least width a sprint's heading can be read in.
const HEADING_REM = 6

// The shortest sprint stays readable, without a short one stretching the whole timeline.
const remPerDay = (shortest: number) => Math.min(Math.max(9 / shortest, 0.75), 2)

export function timeline(sprints: RoadmapSprint[], today: string): RoadmapTimeline {
  const dated = sprints
    .flatMap((s) => {
      if (!s.startsOn || !s.endsOn) return []
      const from = dayOf(s.startsOn)
      const to = dayOf(s.endsOn) + 1
      return to > from ? [{ sprint: s, startsOn: s.startsOn, endsOn: s.endsOn, from, to }] : []
    })
    .sort((a, b) => a.from - b.from || a.sprint.number - b.sprint.number)
  if (!dated.length) return { columns: [], headings: [], rem: 0, today: null, focus: 0 }
  const first = dated[0]!.from
  const days = Math.max(...dated.map((d) => d.to)) - first
  const percent = (n: number) => (n / days) * 100
  const perDay = remPerDay(Math.min(...dated.map((d) => d.to - d.from)))
  const columns = dated.map(({ sprint, startsOn, endsOn, from, to }) => ({
    number: sprint.number,
    title: sprint.title,
    startsOn,
    endsOn,
    left: percent(from - first),
    width: percent(to - from),
  }))
  const groups: { from: number; to: number; sprints: RoadmapColumn[] }[] = []
  dated.forEach(({ from, to }, i) => {
    const group = groups.at(-1)
    if (group && (from - group.from) * perDay < HEADING_REM) {
      group.to = Math.max(group.to, to)
      group.sprints.push(columns[i]!)
    } else groups.push({ from, to, sprints: [columns[i]!] })
  })
  const headings = groups.map((g, i) => ({
    sprints: g.sprints,
    left: percent(g.from - first),
    width: percent(Math.min(g.to, groups[i + 1]?.from ?? g.to) - g.from),
  }))
  const now = dayOf(today) - first
  const inside = now >= 0 && now < days
  return {
    columns,
    headings,
    rem: days * perDay,
    today: inside ? percent(now + 0.5) : null,
    focus: Math.min(Math.max(percent(now + 0.5), 0), 100),
  }
}

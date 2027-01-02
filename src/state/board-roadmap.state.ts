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
  /** Up to the next sprint's start, so headings of overlapping sprints stay apart. */
  headWidth: number
}

export interface RoadmapTimeline {
  columns: RoadmapColumn[]
  /** The timeline's least width. */
  rem: number
  /** The middle of today, or null when it is outside the sprints. */
  today: number | null
}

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
  if (!dated.length) return { columns: [], rem: 0, today: null }
  const first = dated[0]!.from
  const days = Math.max(...dated.map((d) => d.to)) - first
  const percent = (n: number) => (n / days) * 100
  const columns = dated.map(({ sprint, startsOn, endsOn, from, to }, i) => {
    const next = dated[i + 1]?.from ?? to
    return {
      number: sprint.number,
      title: sprint.title,
      startsOn,
      endsOn,
      left: percent(from - first),
      width: percent(to - from),
      headWidth: percent(Math.min(to, next) - from),
    }
  })
  const now = dayOf(today) - first
  return {
    columns,
    rem: days * remPerDay(Math.min(...dated.map((d) => d.to - d.from))),
    today: now >= 0 && now < days ? percent(now + 0.5) : null,
  }
}

/** The viewer's own date, `YYYY-MM-DD`. */
export function localDay(now = new Date()): string {
  const two = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`
}

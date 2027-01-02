import { watch } from 'vue'
import { formatDate } from '../utils/datetime'
import { translate } from './i18n.state'
import type { Sprint, SprintState } from '../types/sprint.types'

export const MAX_SPRINT_TITLE = 256
const DAY = 86_400_000

const RANK = { running: 0, planned: 1, completed: 2 }

/** Running first, then planned by start date, then completed with the newest first. */
export const sortSprints = (sprints: Sprint[]) =>
  [...sprints].sort(
    (a, b) =>
      RANK[a.state] - RANK[b.state] ||
      (a.state === 'completed' ? -1 : 1) * a.startsOn.localeCompare(b.startsOn),
  )

/** The sprints an issue can be put in. */
export const openSprints = (sprints: Sprint[]) =>
  sortSprints(sprints).filter((s) => s.state !== 'completed')

export function stateLabel(state: SprintState, t = translate): string {
  if (state === 'running') return t('sprint.state.running')
  if (state === 'completed') return t('sprint.state.completed')
  return t('sprint.state.planned')
}

const day = (iso: string) => formatDate(`${iso}T12:00:00Z`, 'UTC')

export const sprintDates = (s: Sprint, t = translate) =>
  t('sprint.dates', { start: day(s.startsOn), end: day(s.endsOn) })

/** `YYYY-MM-DD` of the local calendar day. */
export const localDay = (d: Date) =>
  [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-')

const addDays = (iso: string, days: number) =>
  new Date(Date.parse(iso) + days * DAY).toISOString().slice(0, 10)

export function daysLeft(s: Sprint, now: Date, t = translate): string {
  const left = Math.round((Date.parse(s.endsOn) - Date.parse(localDay(now))) / DAY)
  if (left === 0) return t('sprint.endsToday')
  return left > 0 ? t('sprint.daysLeft', left) : t('sprint.daysOver', -left)
}

/** Two weeks from today, or from the day after the last planned one so the dates do not overlap. */
export function nextSprint(sprints: Sprint[], now: Date, t = translate) {
  const after = sprints.map((s) => addDays(s.endsOn, 1))
  const startsOn = [localDay(now), ...after].sort().at(-1)!
  const number = Math.max(0, ...sprints.map((s) => s.number)) + 1
  return {
    title: t('sprint.form.defaultName', { number }),
    startsOn,
    endsOn: addDays(startsOn, 13),
  }
}

/** Calls `close` once a sent write shows its result, or ends without a refusal. */
export function closeWhenDone(
  sent: () => boolean,
  busy: () => boolean,
  failed: () => boolean,
  arrived: () => boolean,
  close: () => void,
) {
  watch(
    () => [busy(), arrived(), failed()] as const,
    ([now, there, refused], [was]) => {
      if (!sent() || now) return
      if (there || (was && !refused)) close()
    },
  )
}

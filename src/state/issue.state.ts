import { translate } from './i18n.state'
import { hexColor, textOn } from '../utils/color'
import type { Translate } from '../types/i18n.types'
import type {
  IssueComment,
  IssueEvent,
  IssueSummary,
  IssueTimelineEntry,
} from '../types/issue.types'

/** Inline colours of a label chip; undefined when the colour is not a hex colour. */
export function labelColors(color: string | undefined) {
  const fill = hexColor(color && !color.startsWith('#') ? `#${color}` : color)
  return fill ? { backgroundColor: fill, color: textOn(fill) } : undefined
}

export type IssueTone = 'open' | 'completed' | 'not_planned' | 'closed'

export const issueTone = (issue: Pick<IssueSummary, 'state' | 'stateReason'>): IssueTone =>
  issue.state === 'open' ? 'open' : (issue.stateReason ?? 'closed')

export function issueToneLabel(tone: IssueTone, t: Translate = translate): string {
  if (tone === 'completed') return t('issueList.tone.completed')
  if (tone === 'not_planned') return t('issueList.tone.notPlanned')
  if (tone === 'closed') return t('issueList.tone.closed')
  return t('issueList.tone.open')
}

export function issueWhen(tone: IssueTone, ago: string, t: Translate = translate): string {
  if (tone === 'completed') return t('issueList.when.completed', { ago })
  if (tone === 'not_planned') return t('issueList.when.notPlanned', { ago })
  if (tone === 'closed') return t('issueList.when.closed', { ago })
  return t('issueList.when.opened', { ago })
}

export const isInternal = (issue: Pick<IssueSummary, 'visibility'>) => issue.visibility !== 'public'

export const isIssueComment = (entry: IssueTimelineEntry): entry is IssueComment =>
  !('kind' in entry)

/** A known kind that carries what its line names. */
export function isShownEvent(e: IssueEvent): boolean {
  if (e.kind === 'labeled') return !!e.label
  if (e.kind === 'assigned') return !!e.assignee
  if (e.kind === 'retitled') return e.from !== undefined && e.to !== undefined
  return e.kind === 'closed' || e.kind === 'reopened'
}

/** The shown entries, and where the gap before `entries[moreAt]` falls among them. */
export function shownTimeline(entries: readonly IssueTimelineEntry[], moreAt = entries.length) {
  const keep = (e: IssueTimelineEntry) => isIssueComment(e) || isShownEvent(e)
  return { shown: entries.filter(keep), moreAt: entries.slice(0, moreAt).filter(keep).length }
}

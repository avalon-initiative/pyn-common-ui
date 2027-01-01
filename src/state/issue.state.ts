import { translate } from './i18n.state'
import { hexColor, textOn } from '../utils/color'
import { formatDate } from '../utils/datetime'
import type { Translate } from '../types/i18n.types'
import type {
  IssueComment,
  IssueEvent,
  IssueRef,
  IssueSummary,
  IssueTimelineEntry,
  IssueType,
  Milestone,
  MilestoneRef,
  MilestoneScope,
} from '../types/issue.types'

/** `#rrggbb` of a label colour written with or without `#`, or null. */
export const labelHex = (color: string | undefined) =>
  hexColor(color && !color.startsWith('#') ? `#${color}` : color)

export const ISSUE_TYPES: readonly IssueType[] = ['epic', 'issue', 'task', 'bug']

/** A type this version does not know is named as the server sends it. */
export function issueTypeName(type: string, t: Translate = translate): string {
  if (type === 'epic') return t('issueType.epic')
  if (type === 'issue') return t('issueType.issue')
  if (type === 'task') return t('issueType.task')
  if (type === 'bug') return t('issueType.bug')
  return type
}

export function issueTypeIcon(type: string): string {
  if (type === 'epic') return 'epic'
  if (type === 'issue') return 'issue'
  if (type === 'task') return 'task'
  if (type === 'bug') return 'bug'
  return 'circle'
}

/** Inline colours of a label chip; undefined when the colour is not a hex colour. */
export function labelColors(color: string | undefined) {
  const fill = labelHex(color)
  return fill ? { backgroundColor: fill, color: textOn(fill) } : undefined
}

export type IssueTone = 'open' | 'completed' | 'not_planned' | 'duplicate' | 'closed'

export const issueTone = (issue: Pick<IssueSummary, 'state' | 'stateReason'>): IssueTone =>
  issue.state === 'open' ? 'open' : (issue.stateReason ?? 'closed')

export function issueToneLabel(tone: IssueTone, t: Translate = translate): string {
  if (tone === 'completed') return t('issueList.tone.completed')
  if (tone === 'not_planned') return t('issueList.tone.notPlanned')
  if (tone === 'duplicate') return t('issueList.tone.duplicate')
  if (tone === 'closed') return t('issueList.tone.closed')
  return t('issueList.tone.open')
}

export function epicToneLabel(tone: IssueTone, t: Translate = translate): string {
  if (tone === 'open') return t('issueList.epic.tone.open')
  if (tone === 'closed') return t('issueList.epic.tone.closed')
  return issueToneLabel(tone, t)
}

export function issueWhen(tone: IssueTone, ago: string, t: Translate = translate): string {
  if (tone === 'completed') return t('issueList.when.completed', { ago })
  if (tone === 'not_planned') return t('issueList.when.notPlanned', { ago })
  if (tone === 'duplicate') return t('issueList.when.duplicate', { ago })
  if (tone === 'closed') return t('issueList.when.closed', { ago })
  return t('issueList.when.opened', { ago })
}

export const isInternal = (issue: Pick<IssueSummary, 'visibility'>) => issue.visibility !== 'public'

export const isIssueComment = (entry: IssueTimelineEntry): entry is IssueComment =>
  !('kind' in entry)

/** A known kind that carries what its line names. */
export function isShownEvent(e: IssueEvent): boolean {
  switch (e.kind) {
    case 'labeled':
    case 'unlabeled':
      return !!e.label
    case 'assigned':
    case 'unassigned':
      return !!e.assignee
    case 'retitled':
    case 'retyped':
      return e.from != null && e.to != null
    case 'visibility_changed':
    case 'milestoned':
    case 'team_assigned':
      return e.to != null
    case 'demilestoned':
    case 'team_unassigned':
      return e.from != null
    case 'closed':
    case 'reopened':
    case 'comment_deleted':
    case 'body_edited':
      return true
    default:
      return false
  }
}

/** The shown entries, and where the gap before `entries[moreAt]` falls among them. */
export function shownTimeline(entries: readonly IssueTimelineEntry[], moreAt = entries.length) {
  const keep = (e: IssueTimelineEntry) => isIssueComment(e) || isShownEvent(e)
  return { shown: entries.filter(keep), moreAt: entries.slice(0, moreAt).filter(keep).length }
}

export const issueRefKey = (r: IssueRef) => `${r.owner}/${r.name}#${r.number}`.toLowerCase()

/** `#N` in the repository `owner/name`, `owner/repo#N` elsewhere. */
export function issueRefText(r: IssueRef, owner: string, name: string): string {
  const here = `${r.owner}/${r.name}`.toLowerCase() === `${owner}/${name}`.toLowerCase()
  return here ? `#${r.number}` : `${r.owner}/${r.name}#${r.number}`
}

/** Reads `#12`, `12` or `owner/repo#12`; null for anything else, pull requests (`!12`) included. */
export function parseIssueRef(text: string, owner: string, name: string): IssueRef | null {
  const m = /^(?:([\w.-]+)\/([\w.-]+)#|#)?([1-9]\d{0,14})$/.exec(text.trim())
  if (!m) return null
  return { owner: m[1] ?? owner, name: m[2] ?? name, number: Number(m[3]) }
}

export const percentDone = (done: number, total: number) =>
  total > 0 ? Math.floor((done / total) * 100) : 0

/** Open, with a due date before the day of `now` where the viewer is. */
export function isOverdue(m: Pick<Milestone, 'state' | 'dueOn'>, now: Date): boolean {
  const two = (n: number) => String(n).padStart(2, '0')
  const today = `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`
  return m.state === 'open' && !!m.dueOn && m.dueOn < today
}

/** `3`, or `organization:3`; also what the server's `milestone` filter takes. */
export const milestoneKey = (number: number, scope?: MilestoneScope) =>
  scope === 'organization' ? `organization:${number}` : String(number)

/** The arguments an event reports a picked key with; the scope only for an organization's. */
export function milestonePick(key: string): [number: number, scope?: 'organization'] {
  const [scope, number] = key.split(':')
  return number === undefined ? [Number(scope)] : [Number(number), 'organization']
}

/** A milestone's name in a menu or select, marking an organization's. */
export const milestoneEntry = (
  m: Pick<MilestoneRef, 'title' | 'scope'>,
  t: Translate = translate,
) => (m.scope === 'organization' ? t('milestoneScope.entry', { title: m.title }) : m.title)

export function milestoneDue(
  m: Pick<Milestone, 'state' | 'dueOn'>,
  now: Date,
  t: Translate = translate,
): string {
  if (!m.dueOn) return t('milestoneList.noDue')
  // A date without a time; UTC keeps it the same day everywhere.
  const date = formatDate(m.dueOn, 'UTC')
  return isOverdue(m, now) ? t('milestoneList.overdue', { date }) : t('milestoneList.due', { date })
}

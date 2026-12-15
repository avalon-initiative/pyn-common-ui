import { translate as t } from '../state/i18n.state'

/** A Retry-After in seconds as words in the language in use, rounded up so the wait is never understated. */
export function formatWait(seconds: number | undefined): string {
  if (seconds === undefined || !(seconds > 0)) return t('wait.moment')
  if (seconds < 60) return t('wait.seconds', Math.ceil(seconds))
  if (seconds < 3600) return t('wait.minutes', Math.ceil(seconds / 60))
  return t('wait.hours', Math.ceil(seconds / 3600))
}

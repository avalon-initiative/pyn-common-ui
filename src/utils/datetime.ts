import { pynLocale } from '../state/locale.state'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const isEnglish = (language: string) => language === 'en' || language.startsWith('en-')

function parts(iso: string, timeZone?: string): Record<string, string> {
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: 'numeric',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  })
  const p: Record<string, string> = Object.fromEntries(
    fmt.formatToParts(new Date(iso)).map((x) => [x.type, x.value]),
  )
  return { ...p, month: MONTHS[Number(p.month) - 1] }
}

/** The date in the language in use: "Jun 09 2026" in English, the language's own order and month names otherwise. */
function format(iso: string, timeZone: string | undefined, time: boolean): string {
  const language = pynLocale().value
  if (!isEnglish(language)) {
    const fmt = new Intl.DateTimeFormat(language, {
      timeZone,
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      ...(time ? { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' as const } : {}),
    })
    return fmt.format(new Date(iso))
  }
  const p = parts(iso, timeZone)
  const day = `${p.month} ${p.day} ${p.year}`
  return time ? `${day} ${p.hour}:${p.minute}` : day
}

/** "Jun 09 2026" in the browser's timezone (or `timeZone`), in the language in use. */
export function formatDate(iso: string, timeZone?: string): string {
  return format(iso, timeZone, false)
}

/** "Jun 09 2026 14:05", 24-hour clock, in the language in use. */
export function formatDateTime(iso: string, timeZone?: string): string {
  return format(iso, timeZone, true)
}

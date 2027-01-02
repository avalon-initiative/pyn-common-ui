/** Calendar arithmetic on `YYYY-MM-DD` days, done in UTC so no time zone can shift a day. */
const pad = (n: number, width = 2) => String(n).padStart(width, '0')

function utc(year: number, month: number, day: number): Date {
  const date = new Date(0)
  date.setUTCFullYear(year, month - 1, day)
  return date
}

const isoOf = (d: Date) =>
  `${pad(d.getUTCFullYear(), 4)}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`

export const dayDate = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number)
  return utc(y, m, d)
}

/** The typed day as `YYYY-MM-DD` (also with `/` or `.`), or '' when it is not a real date. */
export function parseDay(text: string): string {
  const found = /^(\d{4})([-/.])(\d{1,2})\2(\d{1,2})$/.exec(text.trim())
  if (!found) return ''
  const [y, m, d] = [found[1], found[3], found[4]].map(Number)
  const date = utc(y, m, d)
  if (!y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) return ''
  return isoOf(date)
}

export function addDays(iso: string, days: number): string {
  const date = dayDate(iso)
  date.setUTCDate(date.getUTCDate() + days)
  return isoOf(date)
}

/** The same day `months` later, or the last day of a shorter month. */
export function addMonths(iso: string, months: number): string {
  const from = dayDate(iso)
  const [y, m] = [from.getUTCFullYear(), from.getUTCMonth() + 1 + months]
  const last = utc(y, m + 1, 0).getUTCDate()
  return isoOf(utc(y, m, Math.min(from.getUTCDate(), last)))
}

export const daysBetween = (from: string, to: string) =>
  Math.round((dayDate(to).getTime() - dayDate(from).getTime()) / 86_400_000)

const SUNDAY_FIRST = 'BR CA CN HK IL IN JP KR MX PE PH PK SA TW US VE ZA'.split(' ')

type WeekLocale = Intl.Locale & {
  weekInfo?: { firstDay: number }
  getWeekInfo?: () => { firstDay: number }
}

/** The first day of the week in `language`, 0 for Sunday. */
export function weekStart(language: string): number {
  const locale = new Intl.Locale(language).maximize() as WeekLocale
  const info = locale.getWeekInfo?.() ?? locale.weekInfo
  if (info) return info.firstDay % 7
  return SUNDAY_FIRST.includes(locale.region ?? '') ? 0 : 1
}

/** The month of `iso` in weeks of seven, with '' for the days of other months. */
export function monthWeeks(iso: string, first: number): string[][] {
  const start = `${iso.slice(0, 8)}01`
  const lead = (dayDate(start).getUTCDay() - first + 7) % 7
  const length = daysBetween(start, addMonths(start, 1))
  const days = Array.from({ length: Math.ceil((lead + length) / 7) * 7 }, (_, i) =>
    i < lead || i >= lead + length ? '' : addDays(start, i - lead),
  )
  return Array.from({ length: days.length / 7 }, (_, i) => days.slice(i * 7, i * 7 + 7))
}

const named = (language: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(language, { ...options, timeZone: 'UTC', calendar: 'gregory' })

export const monthName = (iso: string, language: string) =>
  named(language, { month: 'long', year: 'numeric' }).format(dayDate(iso))

export const fullDay = (iso: string, language: string) =>
  named(language, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }).format(
    dayDate(iso),
  )

/** The seven column headings, starting on `first`. */
export function weekdayNames(language: string, first: number): { short: string; long: string }[] {
  const short = named(language, { weekday: 'short' })
  const long = named(language, { weekday: 'long' })
  // 2023-01-01 was a Sunday.
  return Array.from({ length: 7 }, (_, i) => {
    const day = utc(2023, 1, 1 + first + i)
    return { short: short.format(day), long: long.format(day) }
  })
}

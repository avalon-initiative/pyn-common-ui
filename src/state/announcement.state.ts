export const ANNOUNCEMENT_TITLE_MAX = 200
/** In bytes, as the server counts it. */
export const ANNOUNCEMENT_LINK_MAX = 200

// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u001f\u007f]/

/** Why a title is refused, or null; the server trims it first. */
export function announcementTitleProblem(title: string): string | null {
  const t = title.trim()
  if (!t) return 'Enter a title.'
  if ([...t].length > ANNOUNCEMENT_TITLE_MAX)
    return `Use at most ${ANNOUNCEMENT_TITLE_MAX} characters.`
  if (CONTROL.test(t)) return 'Remove line breaks and control characters.'
  return null
}

/** Why a link is refused, or null; blank is no link. */
export function announcementLinkProblem(link: string): string | null {
  const l = link.trim()
  if (!l) return null
  if (new TextEncoder().encode(l).length > ANNOUNCEMENT_LINK_MAX)
    return `Use at most ${ANNOUNCEMENT_LINK_MAX} bytes.`
  const scheme = URL.canParse(l) ? new URL(l).protocol : ''
  return scheme === 'http:' || scheme === 'https:' ? null : 'Use an http:// or https:// address.'
}

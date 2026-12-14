import type { AuthLayoutTexts, AuthPicture, AuthPictureInline } from '../types/auth-layout.types'

export const AUTH_LAYOUT_TEXTS: AuthLayoutTexts = {
  line: 'Work together, not over each other.',
  project: 'PYN',
  poweredBy: 'Runs on PYN',
  version: 'Version {version}',
  linksLabel: 'Links',
}

const raw = (load: () => Promise<{ default: string }>) => () => load().then((m) => m.default)

/** The built-in pictures; each is its own chunk, loaded only when chosen. */
export const AUTH_PICTURES: AuthPictureInline[] = [
  { id: 'workbench', load: raw(() => import('../assets/signin/workbench.svg?raw')) },
  { id: 'rails', load: raw(() => import('../assets/signin/rails.svg?raw')) },
  { id: 'city', load: raw(() => import('../assets/signin/city.svg?raw')) },
  { id: 'station', load: raw(() => import('../assets/signin/station.svg?raw')) },
  { id: 'library', load: raw(() => import('../assets/signin/library.svg?raw')) },
]

/** The picture with id `fixed`, none for `none` or an unknown id, else one at random. */
export function pickPicture(
  pictures: AuthPicture[],
  fixed?: string,
  random: () => number = Math.random,
): AuthPicture | null {
  if (fixed === 'none' || pictures.length === 0) return null
  if (fixed) return pictures.find((p) => p.id === fixed) ?? null
  return pictures[Math.floor(random() * pictures.length)] ?? null
}

export function formatVersion(template: string, version: string): string {
  return template.replace('{version}', version)
}

import type { Crumb, TreeEntry } from '../types/tree.types'
import type { FetchedContent, FileBody } from '../types/blob.types'
import { fileExtension, languageFor } from './code.state'
import { repoPath, withBranch } from './repo.state'
import { encodeSegments, treePath } from './tree.state'
import { pluralize } from '../utils/plural'

type Repo = { owner: string; name: string }

/** Largest file the page reads and renders; larger ones are offered as a download. */
export const VIEW_LIMIT = 1024 * 1024

const IMAGES = new Set(['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'ico', 'svg'])
const MARKDOWN = new Set(['md', 'markdown', 'mdown'])
const PLAIN = new Set(['txt', 'log', 'csv', 'tsv', 'env', 'gitignore', 'gitattributes', 'lock'])
const README = /^readme(\.(md|markdown|txt))?$/i

const clean = (path: string) => path.replace(/^\/+|\/+$/g, '')

/** The app route of a file. */
export const blobPath = (r: Repo, path: string, branch?: string): string =>
  repoPath(r, `blob/${encodeSegments(clean(path))}`, branch)

/** The server URL of a file's content at a ref (branch, tag or commit id), or of one revision. */
export function contentUrl(r: Repo, path: string, revision?: number, ref?: string): string {
  const q = new URLSearchParams({ path })
  if (revision !== undefined) q.set('revision', String(revision))
  if (ref) q.set('ref', ref)
  const base = `/v1/repos/${encodeURIComponent(r.owner)}/${encodeURIComponent(r.name)}`
  return `${base}/content?${q}`
}

/** The history tab scoped to one file. */
export const historyLink = (r: Repo, path: string, branch?: string): string =>
  withBranch(`${repoPath(r, 'history')}?path=${encodeURIComponent(path)}`, branch)

export const parentOf = (path: string): string => path.split('/').slice(0, -1).join('/')

export const baseName = (path: string): string => path.slice(path.lastIndexOf('/') + 1)

/** The repository, each folder, then the file as the current location. */
export function fileCrumbs(r: Repo, path: string, branch?: string): Crumb[] {
  const parts = clean(path).split('/')
  const crumbs: Crumb[] = [{ label: r.name, href: treePath(r, '', branch) }]
  parts.forEach((label, i) => {
    const last = i === parts.length - 1
    crumbs.push({
      label,
      href: last ? undefined : treePath(r, parts.slice(0, i + 1).join('/'), branch),
    })
  })
  return crumbs
}

/** The folder's README file, preferring markdown. */
export function readmeEntry(entries: TreeEntry[]): TreeEntry | null {
  const found = entries.filter((e) => e.kind === 'file' && README.test(e.name))
  return found.find((e) => MARKDOWN.has(fileExtension(e.name))) ?? found[0] ?? null
}

export type FileKind = 'markdown' | 'image' | 'text' | 'unknown'

/** Classifies a file by name; 'unknown' needs its bytes sniffed. */
export function fileKind(path: string): FileKind {
  const ext = fileExtension(path)
  if (MARKDOWN.has(ext)) return 'markdown'
  if (IMAGES.has(ext)) return 'image'
  if (languageFor(path) || PLAIN.has(ext) || README.test(baseName(path))) return 'text'
  return 'unknown'
}

function decode(bytes: Uint8Array): string | null {
  if (bytes.includes(0)) return null
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes, { stream: true })
  } catch {
    return null
  }
}

/** What to show for fetched content; binary and oversized files show a download instead. */
export function fileBody(path: string, content: FetchedContent): FileBody {
  if (content.truncated) return { kind: 'large' }
  if (content.bytes.length === 0) return { kind: 'empty' }
  const text = decode(content.bytes)
  if (text === null) return { kind: 'binary' }
  if (fileKind(path) === 'markdown') return { kind: 'markdown', text }
  return { kind: 'code', text, language: languageFor(path) }
}

/** What a path names in its parent folder's listing; null when it matches nothing. */
export const entryAt = (entries: TreeEntry[], path: string): TreeEntry | null =>
  entries.find((e) => e.path === clean(path)) ?? null

/** "188 B", "1.2 KB", "3.4 MB". */
export function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  const units = ['KB', 'MB', 'GB']
  let v = bytes / 1024
  let i = 0
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024
    i++
  }
  return `${v < 10 ? v.toFixed(1) : Math.round(v)} ${units[i]}`
}

/** "9 lines · 188 B" for a text file. */
export function textStats(text: string): string {
  const lines = text === '' ? 0 : text.replace(/\n$/, '').split('\n').length
  const size = formatSize(new TextEncoder().encode(text).length)
  return `${pluralize(lines, 'line')} · ${size}`
}

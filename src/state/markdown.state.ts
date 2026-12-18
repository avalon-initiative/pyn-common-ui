import DOMPurify from 'dompurify'
import { Marked } from 'marked'
import { blobPath, contentUrl } from './blob.state'
import { highlight, languageFromTag } from './code.state'
import { treePath } from './tree.state'

type Repo = { owner: string; name: string }

const escapeAttr = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;')

/** Work the emphasis parser may do per document; it rescans the rest of a span for each delimiter. */
export const EMPHASIS_BUDGET = 8_000_000
/** Deepest nesting of quotes or list indentation formatted; deeper input is shown as plain text. */
export const NESTING_LIMIT = 50

let emphasisWork = 0

const marked = new Marked({
  gfm: true,
  tokenizer: {
    emStrong(src) {
      if (src[0] === '*' || src[0] === '_') {
        emphasisWork += src.length
        if (emphasisWork > EMPHASIS_BUDGET) throw new Error('too many unmatched delimiters')
      }
      return false
    },
  },
  renderer: {
    code({ text, lang }) {
      const language = languageFromTag((lang ?? '').split(/\s/)[0])
      const cls = language ? ` class="language-${escapeAttr(language)}"` : ''
      return `<pre><code${cls}>${highlight(text, language)}</code></pre>\n`
    },
  },
})

const SCHEME = /^([a-z][a-z0-9+.-]*:|\/\/)/i

const safeDecode = (s: string) => {
  try {
    return decodeURIComponent(s)
  } catch {
    return s
  }
}

// Allowlist for untrusted Markdown: no styles, forms, dialogs, SVG or media that loads on its own.
const TAGS = (
  'a abbr b blockquote br caption center cite code dd del details dfn div dl dt em figcaption ' +
  'figure h1 h2 h3 h4 h5 h6 hr i img input ins kbd li mark ol p picture pre q rp rt ruby s samp ' +
  'small span strike strong sub summary sup table tbody td tfoot th thead tr tt u ul var wbr'
).split(' ')
const ATTRS = (
  'align alt checked class colspan datetime dir disabled height href lang open reversed rowspan ' +
  'src start title type valign value width'
).split(' ')
// Only highlighter classes survive, so authored markup cannot borrow the app's own.
const CODE_CLASS = /^(hljs-[\w-]+|language-[\w#+.-]+|[a-z]+_{1,2})$/

function sanitize(raw: string): DocumentFragment {
  const doc = DOMPurify.sanitize(raw, {
    RETURN_DOM_FRAGMENT: true,
    ALLOWED_TAGS: TAGS,
    ALLOWED_ATTR: ATTRS,
    ALLOW_DATA_ATTR: false,
  })
  // Typed nullable; render nothing rather than anything unsanitized.
  if (!doc) return document.createDocumentFragment()
  for (const el of doc.querySelectorAll('[class]')) {
    const code = el.localName === 'code' || el.localName === 'span'
    const kept = code ? [...el.classList].filter((c) => CODE_CLASS.test(c)) : []
    if (kept.length) el.setAttribute('class', kept.join(' '))
    else el.removeAttribute('class')
  }
  // The only form control left is an inert task-list checkbox.
  for (const input of doc.querySelectorAll('input')) {
    if (input.getAttribute('type') === 'checkbox') input.setAttribute('disabled', '')
    else input.remove()
  }
  return doc
}

/** Joins a repo-relative link onto the folder holding the document; null if not repo-relative. */
export function resolveRelative(dir: string, href: string): string | null {
  if (!href || href.startsWith('#') || SCHEME.test(href)) return null
  const [target] = href.split(/[?#]/)
  const parts = target.startsWith('/') ? [] : dir.split('/').filter(Boolean)
  for (const seg of target.split('/')) {
    if (seg === '..') parts.pop()
    else if (seg && seg !== '.') parts.push(safeDecode(seg))
  }
  return parts.join('/')
}

/** GitHub-style heading slug: lowercase, punctuation dropped, spaces to hyphens. */
export function slugify(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\p{M}\s_-]/gu, '')
    .replace(/\s/g, '-')
}

const RESERVED = /^(app|L\d+(-L\d+)?)$/

/** True when an id belongs to the app or a line anchor rather than rendered markdown. */
function isTaken(id: string): boolean {
  if (RESERVED.test(id)) return true
  const el = document.getElementById(id)
  return !!el && !el.closest('[data-markdown]')
}

/** Drops authored ids and names, then gives each heading a unique slug id. */
function assignHeadingIds(doc: DocumentFragment) {
  for (const el of doc.querySelectorAll('[id], [name]')) {
    el.removeAttribute('id')
    el.removeAttribute('name')
  }
  const used = new Set<string>()
  const next = new Map<string, number>()
  for (const h of doc.querySelectorAll('h1, h2, h3, h4, h5, h6')) {
    const base = slugify(h.textContent ?? '')
    if (!base) continue
    let id = base
    let n = next.get(base) ?? 1
    while (used.has(id) || isTaken(id)) id = `${base}-${n++}`
    next.set(base, n)
    used.add(id)
    h.id = id
  }
}

/** Replaces a non-repository image with its alt text, linked to the original when that is http(s). */
function externalImage(img: Element, src: string): Node {
  const alt = img.getAttribute('alt') ?? ''
  const href = src.startsWith('//') ? `https:${src}` : src
  if (!/^https?:\/\//i.test(href) || img.closest('a')) return document.createTextNode(alt)
  const a = document.createElement('a')
  a.href = href
  a.target = '_blank'
  a.rel = 'noopener noreferrer'
  a.textContent = alt || href
  return a
}

/** Longer sources are shown unformatted; parsing time grows with the square of some inputs. */
export const MARKDOWN_LIMIT = 128 * 1024

const plainText = (source: string) =>
  '<p data-capped><em>Shown as plain text: too large or complex to format.</em></p>' +
  `<pre><code>${highlight(source, null)}</code></pre>`

/**
 * Safe HTML for markdown; relative links open in the viewer, relative images load from the server, external ones become
 * text. Without a repository, relative links stay as written and relative images become text too.
 */
export function renderMarkdown(
  source: string,
  repo: Repo | null,
  dir: string,
  branch?: string,
): string {
  if (source.length > MARKDOWN_LIMIT) return plainText(source)
  try {
    return render(source, repo, dir, branch)
  } catch {
    // Deep nesting overflows the parser's stack; the guards above throw for input that would stall it.
    return plainText(source)
  }
}

const QUOTES = /^(?: {0,3}>[ \t]?)+/
const ITEM = /^( *)(?:[-*+]|\d{1,9}[.)])[ \t]/

function tooDeep(source: string): boolean {
  for (const line of source.split('\n')) {
    const quote = QUOTES.exec(line)
    if (quote && quote[0].split('>').length - 1 > NESTING_LIMIT) return true
    const item = ITEM.exec(line)
    if (item && item[1].length > NESTING_LIMIT * 2) return true
  }
  return false
}

function render(source: string, repo: Repo | null, dir: string, branch?: string): string {
  if (tooDeep(source)) throw new Error('nested too deep')
  emphasisWork = 0
  const raw = marked.parse(source, { async: false })
  const doc = sanitize(raw)
  for (const a of doc.querySelectorAll('a[href]')) {
    const href = a.getAttribute('href') ?? ''
    const path = resolveRelative(dir, href)
    if (path !== null) {
      if (!repo) continue
      const folder = href.endsWith('/') || path === ''
      a.setAttribute('href', folder ? treePath(repo, path, branch) : blobPath(repo, path, branch))
    } else if (!href.startsWith('#')) {
      a.setAttribute('target', '_blank')
      a.setAttribute('rel', 'noopener noreferrer')
    }
  }
  for (const img of doc.querySelectorAll('img')) {
    const src = (img.getAttribute('src') ?? '').trim()
    const path = resolveRelative(dir, src)
    if (path !== null && repo) img.setAttribute('src', contentUrl(repo, path, undefined, branch))
    else img.replaceWith(externalImage(img, src))
  }
  for (const table of doc.querySelectorAll('table')) table.setAttribute('tabindex', '0')
  assignHeadingIds(doc)
  const host = document.createElement('div')
  host.append(doc)
  return host.innerHTML
}

import DOMPurify from 'dompurify'
import { Marked, Tokenizer } from 'marked'
import { blobPath, contentUrl } from './blob.state'
import { highlight, languageFromTag } from './code.state'
import { splitRefs, type RefHref } from './refs.state'
import { treePath } from './tree.state'

type Repo = { owner: string; name: string }

const escapeAttr = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;')

/** Work the emphasis parser may do per document: a delimiter that finds no partner scans the rest of its span. */
export const EMPHASIS_BUDGET = 300_000
/** Deepest nesting of quotes or list indentation formatted; deeper input is shown as plain text. */
export const NESTING_LIMIT = 50
/** Most elements open at once in the rendered HTML; sanitizing nested elements grows with the square of the depth. */
export const HTML_DEPTH_LIMIT = 1000

let emphasisWork = 0
let deadline = Infinity

/** Time the parser may take per document; some inputs make its regular expressions rescan the rest of the text per token. */
export const PARSE_TIME_MS = 500

// Called for every block and every inline token, so a runaway parse is stopped between two of them.
function tick(): false {
  if (performance.now() > deadline) throw new Error('parsing took too long')
  return false
}
const watchdog = { space: tick, escape: tick, tag: tick }

const renderer = {
  code({ text, lang }: { text: string; lang?: string }) {
    const language = languageFromTag((lang ?? '').split(/\s/)[0])
    const cls = language ? ` class="language-${escapeAttr(language)}"` : ''
    return `<pre><code${cls}>${highlight(text, language)}</code></pre>\n`
  },
}

const plain = new Marked({ gfm: true, tokenizer: watchdog, renderer })

// Metering makes the parser mask every inline run, which it skips without delimiters, so only documents with some use it.
const metered = new Marked({
  gfm: true,
  tokenizer: {
    ...watchdog,
    emStrong(src, masked, prev) {
      if (src[0] !== '*' && src[0] !== '_') return false
      const token = Tokenizer.prototype.emStrong.call(this, src, masked, prev)
      const open = this.rules.inline.emStrongLDelim.exec(src)
      const opens = open && (open[1] || open[2] || open[3] || open[4])
      const inWord = open?.[4] && this.rules.other.unicodeAlphaNumeric.test(prev ?? '')
      const scanned = !opens || inWord ? 1 : src.length
      emphasisWork += token ? token.raw.length : scanned
      if (emphasisWork > EMPHASIS_BUDGET) throw new Error('too many unmatched delimiters')
      return token
    },
  },
  renderer,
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

/** Links `!12` and `#12` in text outside links and code. */
function linkRefs(doc: DocumentFragment, build: RefHref, repo: Repo | null) {
  const walker = document.createTreeWalker(doc, NodeFilter.SHOW_TEXT)
  const texts: Text[] = []
  while (walker.nextNode()) {
    const node = walker.currentNode as Text
    if (/[#!]\d/.test(node.data) && !node.parentElement?.closest('a, code, pre')) texts.push(node)
  }
  for (const node of texts) {
    const parts = splitRefs(node.data, build, repo)
    if (!parts.some((p) => p.href)) continue
    node.replaceWith(
      ...parts.map(({ text, href }) => {
        if (!href) return document.createTextNode(text)
        const a = document.createElement('a')
        a.setAttribute('href', href)
        a.textContent = text
        return a
      }),
    )
  }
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
  refHref?: RefHref,
): string {
  if (source.length > MARKDOWN_LIMIT) return plainText(source)
  try {
    return render(source, repo, dir, branch, refHref)
  } catch {
    // Deep nesting overflows the parser's stack; the guards above throw for input that would stall it.
    return plainText(source)
  }
}

/** Nesting of a line's prefix: quote and list markers plus indentation (two columns, a tab four, per level). */
function lineDepth(line: string): number {
  let depth = 0
  let col = 0
  let i = 0
  while (i < line.length && depth <= NESTING_LIMIT) {
    const c = line[i]
    if (c === ' ') col++
    else if (c === '\t') col += 4 - (col % 4)
    else if (c === '>') {
      depth++
      if (line[i + 1] === ' ' || line[i + 1] === '\t') i++
    } else {
      let j = i
      if (c === '-' || c === '*' || c === '+') j++
      else {
        while (j < line.length && j - i < 10 && line[j] >= '0' && line[j] <= '9') j++
        if (j === i || j - i > 9 || (line[j] !== '.' && line[j] !== ')')) break
        j++
      }
      if (line[j] !== ' ' && line[j] !== '\t') break
      depth++
      i = j
    }
    i++
    if (col > NESTING_LIMIT * 2) return NESTING_LIMIT + 1
  }
  return depth + Math.floor(col / 2)
}

function tooDeep(source: string): boolean {
  let from = 0
  while (from <= source.length) {
    let to = source.indexOf('\n', from)
    if (to === -1) to = source.length
    if (lineDepth(source.slice(from, to)) > NESTING_LIMIT) return true
    from = to + 1
  }
  return false
}

const HTML_TAG = /<(\/?)([a-zA-Z][\w:-]*)(?:\s[^<>]*)?>|<!/g
const VOID_TAGS = new Set(
  'area base br col embed hr img input link meta source track wbr'.split(' '),
)
/** Most tags and comments in the rendered HTML; the sanitizer's work grows faster than their number. */
export const HTML_NODE_LIMIT = 30_000
const HTML_COMMENT_LIMIT = 1000
const HTML_IMAGE_LIMIT = 3000

// Elements left open nest even when another closes around them, so a closing tag only counts for an open element of its name.
function tooHeavy(html: string): boolean {
  const open = new Map<string, number>()
  let depth = 0
  let nodes = 0
  let comments = 0
  let images = 0
  for (const [tag, close, name] of html.matchAll(HTML_TAG)) {
    if (++nodes > HTML_NODE_LIMIT) return true
    if (tag === '<!') {
      if (++comments > HTML_COMMENT_LIMIT) return true
      continue
    }
    const key = name.toLowerCase()
    if (close) {
      const n = open.get(key)
      if (n) {
        open.set(key, n - 1)
        depth--
      }
    } else if (!VOID_TAGS.has(key) && !tag.endsWith('/>')) {
      open.set(key, (open.get(key) ?? 0) + 1)
      if (++depth > HTML_DEPTH_LIMIT) return true
    } else if (key === 'img' && ++images > HTML_IMAGE_LIMIT) return true
  }
  return false
}

// Marked's text rule looks ahead through a whole run of address characters at every delimiter inside it.
const RUN = /[\w.!#$%&'*+/=?`{|}~-]{64,}/g
const BREAKS = /[\\<![`*~_]/g
export const RUN_WORK_LIMIT = 100_000_000

function runWork(source: string): number {
  let work = 0
  for (const [run] of source.matchAll(RUN)) {
    work += run.length * (run.match(BREAKS)?.length ?? 0)
    if (work > RUN_WORK_LIMIT) break
  }
  return work
}

function render(
  source: string,
  repo: Repo | null,
  dir: string,
  branch?: string,
  refHref?: RefHref,
): string {
  if (tooDeep(source)) throw new Error('nested too deep')
  if (runWork(source) > RUN_WORK_LIMIT) throw new Error('too many delimiters in one word')
  emphasisWork = 0
  deadline = performance.now() + PARSE_TIME_MS
  const raw = (/[*_~]/.test(source) ? metered : plain).parse(source, { async: false })
  if (tooHeavy(raw)) throw new Error('too many elements or nested too deep')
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
  if (refHref) linkRefs(doc, refHref, repo)
  for (const table of doc.querySelectorAll('table')) table.setAttribute('tabindex', '0')
  assignHeadingIds(doc)
  const host = document.createElement('div')
  host.append(doc)
  return host.innerHTML
}

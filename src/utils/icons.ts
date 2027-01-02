import {
  Bell,
  BookMarked,
  BookOpen,
  Building2,
  Calendar,
  ChartColumn,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  CircleDot,
  CircleSlash,
  Code,
  Copy,
  Database,
  Download,
  Ellipsis,
  Eye,
  File,
  Folder,
  GitBranch,
  GitCommitHorizontal,
  GitFork,
  History,
  House,
  Info,
  KeyRound,
  Link,
  List,
  ListFilter,
  Lock,
  LockOpen,
  Mail,
  MapPin,
  Menu,
  OctagonExclamationPoint,
  PanelLeft,
  Globe,
  SquareKanban,
  Workflow,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Star,
  Tag,
  Trash,
  TriangleExclamationPoint,
  User,
  Users,
  X,
  ArrowDownToLine,
  ArrowLeft,
  ArrowUpToLine,
  ChevronUp,
  Circle,
  Columns2,
  FileDiff,
  GitMerge,
  GitPullRequest,
  GitPullRequestClosed,
  GitPullRequestDraft,
  Heart,
  Coffee,
  MessageSquare,
  Pencil,
  Rows2,
  Bug,
  Layers,
  Milestone,
  ArrowDown,
  ArrowUp,
  SquareCheckBig,
  ArrowRight,
  ChartGantt,
  Table2,
  Heading,
  Bold,
  Italic,
  TextQuote,
  ListOrdered,
  ListTodo,
  ExternalLink,
} from '@lucide/icons'
import type { IconNode, IconPack, IconSource } from '../types/icon.types'

/** Bundled Lucide icons keyed by pyn name; a name that is not here draws nothing unless a pack has it. */
export const lucideIcons: IconPack = {
  home: House,
  repo: BookMarked,
  settings: Settings,
  search: Search,
  plus: Plus,
  bell: Bell,
  close: X,
  chevron: ChevronDown,
  menu: Menu,
  key: KeyRound,
  folder: Folder,
  file: File,
  branch: GitBranch,
  lock: Lock,
  info: Info,
  'check-circle': CircleCheck,
  alert: TriangleExclamationPoint,
  stop: OctagonExclamationPoint,
  code: Code,
  insights: ChartColumn,
  check: Check,
  history: History,
  list: List,
  eye: Eye,
  filter: ListFilter,
  user: User,
  star: Star,
  fork: GitFork,
  copy: Copy,
  book: BookOpen,
  tag: Tag,
  users: Users,
  shield: ShieldCheck,
  mail: Mail,
  database: Database,
  download: Download,
  trash: Trash,
  more: Ellipsis,
  sidebar: PanelLeft,
  globe: Globe,
  board: SquareKanban,
  pipeline: Workflow,
  'chevron-left': ChevronLeft,
  'chevron-right': ChevronRight,
  calendar: Calendar,
  commit: GitCommitHorizontal,
  'lock-open': LockOpen,
  'map-pin': MapPin,
  building: Building2,
  link: Link,
  'arrow-down-line': ArrowDownToLine,
  'arrow-left': ArrowLeft,
  'arrow-up-line': ArrowUpToLine,
  'chevron-up': ChevronUp,
  circle: Circle,
  columns: Columns2,
  'file-diff': FileDiff,
  merge: GitMerge,
  'pull-request': GitPullRequest,
  'pull-closed': GitPullRequestClosed,
  'pull-draft': GitPullRequestDraft,
  comment: MessageSquare,
  issue: CircleDot,
  epic: Layers,
  milestone: Milestone,
  'arrow-up': ArrowUp,
  'arrow-down': ArrowDown,
  task: SquareCheckBig,
  bug: Bug,
  'issue-skipped': CircleSlash,
  edit: Pencil,
  rows: Rows2,
  heart: Heart,
  coffee: Coffee,
  'arrow-right': ArrowRight,
  table: Table2,
  roadmap: ChartGantt,
  heading: Heading,
  bold: Bold,
  italic: Italic,
  quote: TextQuote,
  'list-ordered': ListOrdered,
  'list-todo': ListTodo,
  'external-link': ExternalLink,
}

const escape = (v: unknown) =>
  String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

// Shapes and paint only: no styles, handlers, links, ids or external references.
const TAGS = new Set('circle ellipse g line path polygon polyline rect title'.split(' '))
const ATTRS = new Set(
  (
    'clip-rule cx cy d fill fill-opacity fill-rule height opacity pathLength points r rx ry ' +
    'stroke stroke-dasharray stroke-dashoffset stroke-linecap stroke-linejoin ' +
    'stroke-miterlimit stroke-opacity stroke-width transform vector-effect width x x1 x2 y y1 y2'
  ).split(' '),
)
// Paint values go through the CSS parser, so `url()` and escapes that could spell it are refused.
const UNSAFE_VALUE = /url\s*\(|\\/i

function attributes(pairs: [string, unknown][]): string {
  return pairs
    .filter(([k, v]) => ATTRS.has(k) && !UNSAFE_VALUE.test(String(v)))
    .map(([k, v]) => ` ${k}="${escape(v)}"`)
    .join('')
}

function fromElement(el: Element): string {
  if (!TAGS.has(el.localName)) return ''
  const inner =
    el.localName === 'title'
      ? escape(el.textContent ?? '')
      : [...el.children].map(fromElement).join('')
  const attrs = attributes([...el.attributes].map((a) => [a.name, a.value]))
  return `<${el.localName}${attrs}>${inner}</${el.localName}>`
}

/** Rebuilds string markup from an inert parse, keeping only allowed elements. */
function fromString(markup: string): string {
  const doc = new DOMParser().parseFromString(`<svg>${markup}</svg>`, 'text/html')
  return [...(doc.querySelector('svg')?.children ?? [])].map(fromElement).join('')
}

function fromNodes(nodes: IconNode): string {
  if (!Array.isArray(nodes)) return ''
  return nodes
    .map(([tag, attrs, children]) => {
      if (!TAGS.has(tag)) return ''
      const a = attributes(Object.entries(attrs ?? {}))
      return `<${tag}${a}>${children ? fromNodes(children) : ''}</${tag}>`
    })
    .join('')
}

/** Serializes an icon source to allowlisted SVG inner markup, whoever supplied it. */
export function iconMarkup(source: IconSource | undefined): string {
  if (!source) return ''
  if (typeof source === 'string') return fromString(source)
  return fromNodes('node' in source ? source.node : source)
}

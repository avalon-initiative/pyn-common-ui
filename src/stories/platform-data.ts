import type {
  FeatureItem,
  ModePath,
  SiteFooterColumn,
  WorkflowStep,
} from '../types/public-page.types'

export const heroLede =
  'pyn is version control for teams whose code lives next to art, audio and other files nothing can merge. ' +
  'Text is merged as usual; a binary is locked by the one person working on it, and the server enforces it.'

export const policy = `[meta]
default = "shared"

[exclusive]
paths = [
  "art/",
  "**/*.psd",
  "**/*.fbx",
]

[shared]
paths = ["src/", "docs/"]
`

export const modePaths: ModePath[] = [
  { path: 'src/player/movement.rs', mode: 'shared' },
  { path: 'docs/level-design.md', mode: 'shared' },
  { path: 'art/hero.psd', mode: 'exclusive', lockedBy: 'alice' },
  { path: 'art/ui/menu.png', mode: 'exclusive' },
  { path: 'models/ship.fbx', mode: 'exclusive' },
]

export const featureItems: FeatureItem[] = [
  {
    title: 'Locks with leases',
    icon: 'lock',
    body: 'pyn lock gives one person a file until they push. Every lock has a lease, so a forgotten one ends by itself instead of blocking the team.',
  },
  {
    title: 'History you can verify',
    icon: 'shield',
    body: 'Every revision and every audit event carries a hash chained to the one before it, so any change to the past can be found.',
  },
  {
    title: 'Familiar commands',
    icon: 'code',
    body: 'clone, add, commit, push, branch and merge work the way you expect. Underneath is pyn’s own storage, diff, merge, locking and protocol: it never runs git or loads a git library.',
  },
  {
    title: 'Large files',
    icon: 'database',
    body: 'Big binaries are streamed and stored in chunks, so art, audio and builds live in the same repository as the code.',
  },
  {
    title: 'Organizations and access',
    icon: 'users',
    body: 'Organizations, teams and per-repository roles decide who can read, write and lock, and the server enforces every one.',
  },
  {
    title: 'Built-in CI',
    icon: 'check',
    body: 'Checks that run on every push, from the same server that holds the code.',
    later: true,
  },
]

export const workflowSteps: WorkflowStep[] = [
  {
    title: 'Clone',
    body: 'Get a work tree. Exclusive files arrive read-only until you lock them.',
    lines: ['pyn clone acme/skyrunner', 'cd skyrunner'],
  },
  {
    title: 'Lock',
    body: 'Take the file before you open it. If someone holds it, pyn says who and until when.',
    lines: ['pyn lock art/hero.psd'],
  },
  {
    title: 'Edit',
    body: 'Work in any tool. Nobody else can commit the file while you hold it.',
    lines: ['# Work as usual', 'pyn status'],
  },
  {
    title: 'Commit',
    body: 'Commit and push. Publishing releases your lock.',
    lines: ['pyn add art/hero.psd', 'pyn commit -m "New hero art"', 'pyn push'],
  },
]

export const installLines = [
  'curl -fsSL https://raw.githubusercontent.com/avalon-initiative/pyn/main/scripts/install.sh | bash',
]

export const installPoints = [
  'Ubuntu or Debian, on a virtual machine or in a container',
  'Docker, or a native systemd service with PostgreSQL',
  'Checks its configuration before it starts anything',
]

export const platformFooter: SiteFooterColumn[] = [
  {
    title: 'Product',
    links: [
      { label: 'Platform', href: '#platform' },
      { label: 'About', href: '#about' },
      { label: 'Explore repositories', href: '#explore' },
    ],
  },
  {
    title: 'Docs',
    links: [
      { label: 'Getting started', href: '#getting-started' },
      { label: 'Shared and exclusive paths', href: '#modes' },
      { label: 'Familiar commands', href: '#commands' },
    ],
  },
  {
    title: 'Project',
    links: [
      { label: 'Source code', href: '#source' },
      { label: 'Releases', href: '#releases' },
      { label: 'Support pyn', href: '#support' },
    ],
  },
]

import type { TabItem } from '../types/tabs.types'
import type { TreeEntry } from '../types/tree.types'

// Fixed clock so the times and lease labels never drift.
export const pictureNow = new Date('2026-10-08T12:00:00Z')

const ago = (hours: number) => new Date(pictureNow.getTime() - hours * 3_600_000).toISOString()
const ahead = (hours: number) => new Date(pictureNow.getTime() + hours * 3_600_000).toISOString()

const change = (
  id: number,
  path: string,
  message: string,
  hours: number,
  hash: string,
  mode: 'shared' | 'exclusive' = 'shared',
) => ({
  id,
  path,
  author: 'alice',
  message,
  created_at: ago(hours),
  commit: hash.padEnd(64, '0'),
  mode,
})

/** Plain demo rows: `TreeEntry` is data only, so an illustration needs no server. */
export const pictureEntries: TreeEntry[] = [
  {
    kind: 'folder',
    name: '.pyn',
    path: '.pyn',
    mode: 'shared',
    last_change: change(41, '.pyn/pyn.toml', 'Lock the art folders', 72, '8a2d5f019c'),
  },
  {
    kind: 'folder',
    name: 'Content',
    path: 'Content',
    mode: 'exclusive',
    last_change: change(
      42,
      'Content/World/Main.umap',
      'Block out the second level',
      1,
      'c41b7e90d3',
      'exclusive',
    ),
    locked_count: 3,
  },
  {
    kind: 'folder',
    name: 'Source',
    path: 'Source',
    mode: 'shared',
    last_change: change(43, 'Source/Player.cpp', 'Merge double jump', 2, '17fe83a6b5'),
  },
  {
    kind: 'file',
    name: 'README.md',
    path: 'README.md',
    mode: 'shared',
    last_change: change(44, 'README.md', 'Add build steps', 48, 'd9036c4fa2'),
  },
  {
    kind: 'file',
    name: 'Skyrunner.uproject',
    path: 'Skyrunner.uproject',
    mode: 'exclusive',
    last_change: change(
      45,
      'Skyrunner.uproject',
      'Enable the water plugin',
      30,
      '62b8e1d74c',
      'exclusive',
    ),
    lock: {
      path: 'Skyrunner.uproject',
      owner: 'alice',
      acquired_at: ago(3),
      expires_at: ahead(5),
    },
  },
  {
    kind: 'file',
    name: 'Icon.png',
    path: 'Icon.png',
    mode: 'exclusive',
    last_change: change(46, 'Icon.png', 'New store icon', 168, 'f5a7092e18', 'exclusive'),
  },
]

export const pictureTabs: TabItem[] = [
  { label: 'Code', href: '#code', icon: 'code', current: true },
  { label: 'Pull requests', href: '#pulls', icon: 'pull-request', count: 2 },
  { label: 'Locks', href: '#locks', icon: 'lock', count: 4 },
  { label: 'History', href: '#history', icon: 'history' },
]

export const pictureTerminal = [
  { kind: 'prompt', text: 'pyn lock Content/World/Main.umap' },
  { kind: 'error', text: 'lock held: alice has Content/World/Main.umap' },
  { kind: 'muted', text: '  lease ends in 6h, or when alice commits' },
  { kind: 'prompt', text: 'pyn lock Content/Textures/Sky.png' },
  { kind: 'ok', text: 'locked Content/Textures/Sky.png for 8h' },
] as const

import type { CommandLine } from '../types/command-block.types'
import type { LockInfo } from '../types/lock.types'

export const cardNow = new Date('2026-10-08T12:00:00Z')

const inHours = (h: number) => new Date(cardNow.getTime() + h * 3_600_000).toISOString()

export const terminalLines: CommandLine[] = [
  { kind: 'prompt', text: 'pyn lock art/hero.psd' },
  { kind: 'error', text: 'error: art/hero.psd is locked by alice (3h left)' },
  { kind: 'prompt', text: 'pyn lock art/ui/menu.png' },
  { kind: 'success', text: 'Locked art/ui/menu.png for 8h' },
  { kind: 'prompt', text: 'pyn status' },
  { kind: 'output', text: 'On branch main, 1 lock held' },
]

export const demoLocks: LockInfo[] = [
  {
    path: 'art/hero.psd',
    owner: 'alice',
    identity: { user: 'alice', display_name: 'Alice Moreau' },
    expires_at: inHours(3),
  },
  {
    path: 'models/ship.fbx',
    owner: 'bob',
    identity: { user: 'bob', display_name: 'Bob Okafor' },
    expires_at: inHours(0.25),
  },
  {
    path: 'art/ui/menu.png',
    owner: 'jamie',
    identity: { user: 'jamie', display_name: 'Jamie Lee' },
    expires_at: inHours(8),
  },
]

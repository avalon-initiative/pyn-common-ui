import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import {
  PynFileBar,
  PynLocksPage,
  PynMyLocks,
  PynRepoDetails,
  lockLimitSource,
  lockUsageText,
} from '../src'
import { lockedEntry } from '../src/stories/file-data'
import { locksPageLocks, locksPageNow } from '../src/stories/locks-page-data'

const details = {
  owner: 'acme',
  visibility: 'private' as const,
  leaseHours: 8,
  createdAt: '2026-01-01T00:00:00Z',
  files: 3,
  exclusiveFiles: 1,
  sharedFiles: 2,
}
const unlocked = { ...lockedEntry, lock: null }

describe('lock limit', () => {
  it('names where the limit comes from', () => {
    expect(lockLimitSource({ max_locks_set_by_policy: true, max_locks_per_user_setting: 3 })).toBe(
      'policy',
    )
    expect(lockLimitSource({ max_locks_per_user_setting: 3 })).toBe('setting')
    expect(lockLimitSource({ max_locks_per_user_setting: null })).toBe('default')
    expect(lockUsageText(1, 5)).toBe('You hold 1 of 5 locks in this repository')
    expect(lockUsageText(1, 5, '')).toBe('You hold 1 of 5 locks')
    expect(lockUsageText(4, 5, undefined, true)).toBe(
      'You and your agents hold 4 of 5 locks in this repository',
    )
  })

  it('PynRepoDetails shows the limit, its source and the longest hold only when given', () => {
    const plain = mount(PynRepoDetails, { props: details })
    expect(plain.find('[data-lock-limit]').exists()).toBe(false)
    expect(plain.text()).not.toContain('longest hold')
    const w = mount(PynRepoDetails, {
      props: { ...details, maxLocks: 1, maxLocksSource: 'policy', maxLeaseHours: 72 },
    })
    expect(w.find('[data-lock-limit]').text()).toMatch(
      /Lock limit 1 per person\s*· set in pyn.toml/,
    )
    expect(w.text()).toContain('72 hours longest hold')
  })

  it('PynFileBar disables Lock at the limit and names the held lock', async () => {
    const props = { owner: 'acme', name: 'game', entry: unlocked, lockable: true }
    const open = mount(PynFileBar, {
      props: { ...props, lockLimit: { limit: 2, held: [{ path: 'a.blend' }] } },
    })
    expect(open.find('button:not([aria-label])').attributes('disabled')).toBeUndefined()
    expect(open.find('[data-lock-limit]').exists()).toBe(false)

    const w = mount(PynFileBar, {
      props: {
        ...props,
        lockLimit: {
          limit: 2,
          held: [{ path: 'levels/forest.blend', href: '/f' }, { path: 'b.blend' }],
          locksHref: '/locks',
        },
      },
    })
    const lock = w.findAll('button').find((b) => b.text() === 'Lock')!
    expect(lock.attributes('disabled')).toBeDefined()
    const reason = w.find('[data-lock-limit]')
    expect(lock.attributes('aria-describedby')).toBe(reason.attributes('id'))
    expect(reason.text()).toMatch(
      /^You hold 2 of 2 locks: levels\/forest.blend, and 1 more\. Release one to lock this file\.$/,
    )
    expect(reason.findAll('a').map((a) => a.attributes('href'))).toEqual(['/f', '/locks'])
    await lock.trigger('click')
    expect(w.emitted('lock')).toBeUndefined()
  })

  it('PynLocksPage counts the viewer’s live locks and renews', async () => {
    const w = mount(PynLocksPage, {
      props: {
        locks: locksPageLocks,
        now: locksPageNow,
        me: 'alice',
        lockLimit: 1,
        renewable: true,
      },
    })
    expect(w.find('[data-lock-usage]').text()).toBe(
      'You hold 1 of 1 locks in this repository. Release one to lock another file.',
    )
    const renews = w.findAll('button').filter((b) => b.text() === 'Renew')
    expect(renews).toHaveLength(1)
    await renews[0]!.trigger('click')
    expect(w.emitted('renew')![0]![0]).toMatchObject({ path: 'Content/Maps/Main.umap' })

    const off = mount(PynLocksPage, {
      props: { locks: locksPageLocks, now: locksPageNow, me: 'alice' },
    })
    expect(off.find('[data-lock-usage]').exists()).toBe(false)
    expect(off.findAll('button').some((b) => b.text() === 'Renew')).toBe(false)
  })

  it('PynMyLocks lists usage per repository and renews', async () => {
    const lock = {
      owner: 'acme',
      name: 'game',
      path: 'a.blend',
      acquired_at: '2026-11-22T09:00:00Z',
      expires_at: '2026-11-22T15:00:00Z',
    }
    const w = mount(PynMyLocks, {
      props: { locks: [lock], renewable: true, limits: { 'acme/game': 1, 'acme/other': 3 } },
    })
    expect(w.findAll('[aria-label="Lock limits"] li').map((l) => l.text())).toEqual([
      'You hold 1 of 1 locks in acme/game',
    ])
    await w.get('[aria-label="Renew a.blend"]').trigger('click')
    expect(w.emitted('renew')![0]).toEqual([lock])
  })
})

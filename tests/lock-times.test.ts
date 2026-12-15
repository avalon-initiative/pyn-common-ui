import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import {
  PynFileTree,
  PynLockBadge,
  PynLockHolder,
  PynLockedFiles,
  PynLocks,
  PynLocksPage,
  PynPolicyPreview,
  byExpiry,
  filterLockRows,
  formatLease,
  lockRowState,
  lockState,
  rowTime,
} from '../src'
import { lock, now, outsiderLock, summary } from '../src/stories/landing-data'
import { locksPageLocks, locksPageNow, outsiderLocks } from '../src/stories/locks-page-data'

const hidden = outsiderLock('Content/Hidden.umap')

describe('locks without times', () => {
  it('formatLease is empty without a time', () => {
    expect(formatLease(undefined, now)).toBe('')
    expect(formatLease(null, now)).toBe('')
  })

  it('lockState keeps an untimed lock held, never expiring', () => {
    expect(lockState(hidden, undefined, now)).toBe('locked')
    expect(lockState(hidden, 'jamie', now)).toBe('locked')
    expect(lockState({ ...hidden, owner: 'jamie' }, 'jamie', now)).toBe('mine')
  })

  it('lockRowState and the views treat an untimed lock as neither expiring nor stale', () => {
    const row = outsiderLocks[0]!
    expect(lockRowState(row, undefined, locksPageNow)).toBe('locked')
    for (const view of ['expiring', 'stale'] as const)
      expect(filterLockRows(outsiderLocks, view, '', undefined, locksPageNow)).toEqual([])
    expect(filterLockRows(outsiderLocks, 'all', '', undefined, locksPageNow)).toHaveLength(4)
  })

  it('byExpiry sorts soonest first and untimed locks last', () => {
    const mixed = [
      hidden,
      lock('b', 'bob', 300),
      outsiderLock('c'),
      lock('a', 'amy', 10),
      { ...lock('d', 'dan', 60), expires_at: null },
    ]
    expect([...mixed].sort(byExpiry).map((l) => l.path)).toEqual([
      'a',
      'b',
      'Content/Hidden.umap',
      'c',
      'd',
    ])
  })

  it('rowTime falls back to the last change, not a lease', () => {
    expect(rowTime(hidden, '2026-10-08T10:00:00Z', now)).toMatchObject({ lease: false })
    expect(rowTime(hidden, null, now)).toBeNull()
  })

  it('PynLockHolder and PynLockBadge show "Locked" with no lease', () => {
    const b = mount(PynLockHolder, { props: { now, lock: hidden } }).find('[data-holder]')
    expect(b.text()).toBe('Locked')
    expect(b.attributes('aria-label')).toBe('Locked')
    const badge = mount(PynLockBadge, { props: { now, lock: hidden } })
    expect(badge.attributes('data-state')).toBe('locked')
    expect(badge.text()).toBe('Locked')
  })

  it('PynLocks lists the path with no lease or expiry hint', () => {
    const w = mount(PynLocks, { props: { now, locks: [hidden] } })
    expect(w.text()).toContain('Content/Hidden.umap')
    expect(w.text()).not.toContain('expired')
    expect(w.find('[title]').exists()).toBe(false)
  })

  it('PynLocksPage shows the state without lease, taken time or tooltips', () => {
    const w = mount(PynLocksPage, { props: { locks: outsiderLocks, now: locksPageNow } })
    const leases = w.findAll('[data-lease]')
    expect(leases.map((l) => l.text())).toEqual(['Locked', 'Locked', 'Locked', 'Locked'])
    expect(w.findAll('tbody td[title]')).toHaveLength(0)
    expect(w.text()).not.toMatch(/expired|ago/)
  })

  it('PynLocksPage still shows leases for timed locks beside untimed ones', () => {
    const w = mount(PynLocksPage, {
      props: { locks: [locksPageLocks[0]!, outsiderLocks[1]!], now: locksPageNow },
    })
    expect(w.findAll('[data-lease]').map((l) => l.text())).toEqual(['Locked 3h 42m', 'Locked'])
  })

  it('PynLockedFiles lists timed locks first and untimed ones last', () => {
    const locks = [hidden, ...summary.locks]
    const w = mount(PynLockedFiles, { props: { owner: 'acme', name: 'castle-quest', locks, now } })
    expect(w.findAll('li').map((li) => li.text())).toEqual([
      expect.stringContaining('Level02.umap'),
      expect.stringContaining('Content/Levels/Level01.umap'),
      expect.stringContaining('Content/Hidden.umap'),
    ])
  })

  it('PynPolicyPreview leaves out the expiry of an untimed lock', () => {
    const preview = { to_exclusive: [], to_shared: [], released_locks: [hidden], stranded: [] }
    const w = mount(PynPolicyPreview, { props: { preview } })
    expect(w.text()).toContain('Locks That Would Be Released (1)')
    expect(w.text()).not.toContain('expires')
  })

  it('PynFileTree names no holder for a lock without one', () => {
    const entries = [
      {
        name: 'Hidden.umap',
        path: 'Hidden.umap',
        kind: 'file' as const,
        mode: 'exclusive' as const,
        lock: hidden,
      },
    ]
    const w = mount(PynFileTree, { props: { owner: 'acme', name: 'castle-quest', entries } })
    expect(w.text()).toContain('Locked')
    expect(w.text()).not.toContain('undefined')
  })
})

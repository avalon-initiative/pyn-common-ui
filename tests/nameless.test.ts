import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import {
  PynActivity,
  PynDashboardActivity,
  PynLockBadge,
  PynLockHolder,
  PynLocks,
  PynLocksPage,
  PynPerson,
  activityAction,
  filterActivity,
  filterLockRows,
  lockRowState,
  lockState,
} from '../src'
import { lock, now } from '../src/stories/landing-data'
import { locksPageLocks, locksPageNow } from '../src/stories/locks-page-data'
import { repoActivity, now as dashNow } from '../src/stories/dashboard-data'

const nameless = { ...lock('a', '', 300), owner: undefined }

describe('locks without a holder', () => {
  it('never read as the viewer’s own, signed in or out', () => {
    expect(lockState(nameless, undefined, now)).toBe('locked')
    expect(lockState(nameless, 'jamie', now)).toBe('locked')
    const row = { ...locksPageLocks[2]!, owner: null }
    expect(lockRowState(row, undefined, locksPageNow)).toBe('locked')
    expect(filterLockRows([row], 'mine', '', undefined, locksPageNow)).toEqual([])
    expect(filterLockRows([row], 'all', 'theme', undefined, locksPageNow)).toHaveLength(1)
  })

  it('PynLockHolder shows "Locked" with a hint without a name', () => {
    const b = mount(PynLockHolder, { props: { now, lock: nameless } }).find('[data-holder]')
    expect(b.attributes('data-holder')).toBe('locked')
    expect(b.text()).toBe('Locked')
    expect(b.attributes('aria-label')).toBe('Locked, 5h 0m left')
  })

  it('PynLockBadge shows "Locked" and the lease', () => {
    const w = mount(PynLockBadge, { props: { now, lock: nameless } })
    expect(w.text()).toBe('Locked5h 0m')
    expect(w.findComponent(PynPerson).exists()).toBe(false)
  })

  it('PynLocks lists the lease alone', () => {
    const w = mount(PynLocks, { props: { now, locks: [nameless] } })
    expect(w.findComponent(PynPerson).exists()).toBe(false)
    expect(w.text()).toContain('5h 0m')
    expect(w.text()).not.toContain('·')
  })

  it('PynLocksPage shows "Locked" as the holder and nothing under the path', () => {
    const locks = locksPageLocks.map((l) => ({ ...l, owner: undefined, identity: undefined }))
    const w = mount(PynLocksPage, { props: { locks, now: locksPageNow } })
    expect(w.findComponent(PynPerson).exists()).toBe(false)
    const holders = w.findAll('tbody td').filter((td) => td.classes().some((c) => /holder/.test(c)))
    expect(holders.map((h) => h.text())).toEqual(['Locked', 'Locked', 'Locked', 'Locked'])
    expect(w.findAll('tbody tr').map((r) => r.find('td > span').text())).toEqual(
      locksPageLocks.map((l) => l.path),
    )
    expect(w.findAll('button').some((b) => b.text() === 'Release')).toBe(false)
  })
})

describe('activity without an actor', () => {
  const entry = { id: 1, at: '2026-10-01T00:00:00Z', action: 'checkout', path: 'Hero.psd' }

  it('capitalises the action only when it leads', () => {
    expect(activityAction(entry)).toBe('Locked')
    expect(activityAction({ ...entry, actor: 'bob' })).toBe('locked')
  })

  it('PynActivity shows the action alone, with no avatar or initial', () => {
    const w = mount(PynActivity, { props: { entries: [entry], now } })
    const li = w.find('li')
    expect(li.find('strong').exists()).toBe(false)
    expect(li.find('[aria-hidden=true]').exists()).toBe(false)
    expect(li.find('p').text()).toBe('Locked Hero.psd')
  })

  it('PynDashboardActivity shows the action alone and still filters', () => {
    const entries = repoActivity.map((e) => ({
      ...e,
      actor: undefined,
      actor_current: undefined,
      actor_public: undefined,
    }))
    const w = mount(PynDashboardActivity, { props: { entries, now: dashNow } })
    const row = w.find('[data-activity]')
    expect(row.find('strong').exists()).toBe(false)
    expect(row.find('img').exists()).toBe(false)
    expect(row.text()).toMatch(/^Locked/)
    expect(filterActivity(entries, 'locked')).not.toHaveLength(0)
  })
})

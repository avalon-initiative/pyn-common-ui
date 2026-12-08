import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { PynLocksPage, filterLockRows, lockRowFromMine, lockRowState, lockViews } from '../src'
import { locksPageLocks as locks, locksPageNow as now } from '../src/stories/locks-page-data'

const make = (props: Record<string, unknown> = {}) =>
  mount(PynLocksPage, { props: { locks, now, me: 'alice', ...props }, attachTo: document.body })

describe('locks page state', () => {
  it('classifies rows', () => {
    expect(locks.map((l) => lockRowState(l, 'alice', now))).toEqual([
      'mine',
      'expiring',
      'locked',
      'stale',
    ])
  })

  it('hides Mine when the viewer is unknown', () => {
    expect(lockViews()).toEqual(['all', 'expiring', 'stale'])
    expect(lockViews('a')).toContain('mine')
  })

  it('filters by view and search', () => {
    const paths = (view: 'all' | 'mine' | 'expiring' | 'stale', q = '') =>
      filterLockRows(locks, view, q, 'alice', now).map((l) => l.path)
    expect(paths('mine')).toEqual(['Content/Maps/Main.umap'])
    expect(paths('expiring')).toEqual(['Content/Art/Hero.psd'])
    expect(paths('stale')).toEqual(['Content/Art/Old/Concept.psd'])
    expect(paths('all', 'BOB')).toHaveLength(2)
  })

  it('turns a personal lock into a row with its repository', () => {
    const r = lockRowFromMine(
      { owner: 'o', name: 'n', path: 'a', acquired_at: 'x', expires_at: 'y' },
      'me',
    )
    expect(r).toMatchObject({ owner: 'me', repo: 'o/n', repoHref: '/o/n' })
  })
})

describe('PynLocksPage', () => {
  it('lists the views and the columns', () => {
    const w = make()
    expect(w.findAll('nav a').map((l) => l.text())).toEqual([
      'All',
      'Mine',
      'Expiring soon',
      'Stale',
    ])
    expect(w.findAll('th').map((h) => h.text())).toEqual([
      'Path',
      'Holder',
      'Mode',
      'Taken',
      'Expires',
      'Actions',
    ])
    expect(w.findAll('tbody tr')).toHaveLength(4)
  })

  it('reads lock state at a glance', () => {
    const rows = make().findAll('tbody tr')
    expect(rows.map((r) => r.attributes('data-state'))).toEqual([
      'mine',
      'expiring',
      'locked',
      'stale',
    ])
    expect(rows[0].find('td:nth-child(2)').text()).toBe('You')
    expect(rows[1].find('[data-lease]').text()).toContain('12m')
    expect(rows[3].find('[data-lease]').text()).toContain('expired')
    expect(rows[0].text()).toContain('Exclusive')
  })

  it('releases own locks and offers force release only with permission', async () => {
    const w = make()
    expect(w.find('button[aria-label^="Force release"]').exists()).toBe(false)
    await w.find('button[aria-label="Release Content/Maps/Main.umap"]').trigger('click')
    expect(w.emitted('release')![0][0]).toMatchObject({ path: 'Content/Maps/Main.umap' })
  })

  it('asks for a reason before force releasing', async () => {
    const w = make({ canForce: true })
    expect(w.find('button[aria-label="Force release Content/Maps/Main.umap"]').exists()).toBe(false)
    await w.find('button[aria-label="Force release Content/Art/Hero.psd"]').trigger('click')
    await w.find('input[aria-label^="Reason"]').setValue(' stuck ')
    await w.find('form').trigger('submit')
    expect(w.emitted('forceRelease')![0][0]).toMatchObject({
      lock: { path: 'Content/Art/Hero.psd' },
      reason: 'stuck',
    })
    expect(w.find('form').exists()).toBe(false)
  })

  it('shows a repository column for personal rows', () => {
    const w = make({
      locks: [
        lockRowFromMine(
          {
            owner: 'o',
            name: 'n',
            path: 'p',
            acquired_at: '2026-11-22T10:00:00Z',
            expires_at: '2026-11-22T14:00:00Z',
          },
          'alice',
        ),
      ],
    })
    expect(w.findAll('th').map((h) => h.text())).toContain('Repository')
    expect(w.find('tbody a').attributes('href')).toBe('/o/n')
  })

  it('opens the chosen view and searches', async () => {
    const w = make({ view: 'stale' })
    expect(w.find('nav a[aria-current=page]').text()).toBe('Stale')
    expect(w.findAll('tbody tr')).toHaveLength(1)
    await w.find('input[type=search]').setValue('zzz')
    expect(w.text()).toContain('No matching locks')
  })

  it('uses the shared empty state, loading and error', () => {
    expect(make({ locks: [] }).text()).toContain('No locks held')
    expect(make({ loading: true }).find('[role=status]').exists()).toBe(true)
    expect(make({ error: 'boom' }).find('[role=alert]').text()).toBe('boom')
  })
})

describe('bulk release', () => {
  const mineRow = (name: string, path: string) =>
    lockRowFromMine(
      {
        owner: 'o',
        name,
        path,
        acquired_at: '2026-11-22T10:00:00Z',
        expires_at: '2026-11-22T14:00:00Z',
      },
      'alice',
    )
  const personal = [mineRow('n', 'a.psd'), mineRow('m', 'b.psd')]

  it('has no checkboxes or bulk buttons without bulk', () => {
    const w = make()
    expect(w.find('input[type=checkbox]').exists()).toBe(false)
    expect(w.text()).not.toContain('Release all')
  })

  it('selects only the viewer own locks and releases the selection', async () => {
    const w = make({ bulk: true })
    expect(w.findAll('tbody input[type=checkbox]')).toHaveLength(1)
    const selected = w.findAll('button').find((b) => b.text() === 'Release selected')!
    expect(selected.text()).toBe('Release selected')
    expect(selected.attributes('disabled')).toBeDefined()
    await w.find('input[aria-label="Select Content/Maps/Main.umap"]').setValue(true)
    expect(w.text()).toContain('1 selected')
    await selected.trigger('click')
    expect(w.emitted('releaseMany')![0][0]).toEqual([
      expect.objectContaining({ path: 'Content/Maps/Main.umap' }),
    ])
    expect(w.text()).toContain('0 selected')
  })

  it('select-all picks every own row; Release all ignores the selection', async () => {
    const w = make({ bulk: true, locks: personal })
    await w.find('input[aria-label="Select all of your locks"]').setValue(true)
    expect(w.text()).toContain('2 selected')
    await w.find('input[aria-label="Select all of your locks"]').setValue(false)
    expect(w.text()).toContain('0 selected')
    const all = w.findAll('button').find((b) => b.text() === 'Release all')!
    await all.trigger('click')
    expect(w.emitted('releaseMany')![0][0]).toHaveLength(2)
  })

  it('disables the bulk buttons while busy', () => {
    const w = make({ bulk: true, locks: personal, busy: true })
    expect(
      w
        .findAll('button')
        .find((b) => b.text() === 'Release all')!
        .attributes('disabled'),
    ).toBeDefined()
  })

  it('names the repository under the path for narrow rows', () => {
    const w = make({ locks: personal })
    const under = w.find('tbody tr td [class*=underRepo]')
    expect(under.text()).toBe('o/n')
    expect(under.find('a').attributes('href')).toBe('/o/n')
  })

  it('repeats the lease under the path for the narrowest rows', () => {
    const rows = make().findAll('tbody tr')
    for (const r of rows) {
      expect(r.find('[class*=underLease]').text()).toBe(r.find('[data-lease]').text())
    }
  })

  it('marks a table with repositories, which drops other columns first', () => {
    expect(make({ locks: personal }).find('table').attributes('data-repo')).toBeDefined()
    expect(make().find('table').attributes('data-repo')).toBeUndefined()
  })
})

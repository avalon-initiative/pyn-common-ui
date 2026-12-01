import { afterEach, describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import {
  PynBranchesPage,
  PynFilterList,
  PynLoadMore,
  PynLocksPage,
  PynOrgHome,
  PynPeopleList,
  PynProfileLayout,
  PynRepoList,
  PynSettingsLayout,
  takesViewClick,
} from '../src'
import { branchesPageBranches as branches } from '../src/stories/branches-page-data'
import { locksPageLocks as locks, locksPageNow } from '../src/stories/locks-page-data'
import { repos, starred } from '../src/stories/profile-data'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const mounted: VueWrapper<any>[] = []
afterEach(() => mounted.splice(0).forEach((w) => w.unmount()))

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const track = <T extends VueWrapper<any>>(w: T) => (mounted.push(w), w)
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const loadMore = (w: VueWrapper<any>) => w.find('[data-load-more] button')

describe('PynLoadMore', () => {
  it('emits more, and reads Loading… disabled while busy', async () => {
    const w = mount(PynLoadMore)
    expect(w.find('button').text()).toBe('Load more')
    await w.find('button').trigger('click')
    expect(w.emitted('more')).toHaveLength(1)
    await w.setProps({ busy: true })
    const b = w.find('button')
    expect(b.text()).toBe('Loading…')
    expect(b.attributes('disabled')).toBeDefined()
    expect(b.attributes('aria-busy')).toBe('true')
    expect(w.find('[role=status]').text()).toBe('Loading more')
  })

  it('takes a label', () => {
    expect(mount(PynLoadMore, { props: { label: 'Load older events' } }).text()).toContain(
      'Load older events',
    )
  })
})

describe('PynPeopleList hasMore', () => {
  it('uses hasMore, not more', () => {
    const people = [{ identity: { user: 'alice' } }]
    expect(loadMore(mount(PynPeopleList, { props: { people, hasMore: true } })).exists()).toBe(true)
    expect(loadMore(mount(PynPeopleList, { props: { people } })).exists()).toBe(false)
  })
})

describe('PynFilterList load more', () => {
  it('shows on the last page only, and not while loading or failed', async () => {
    const w = mount(PynFilterList, { props: { count: 40, pageSize: 30, hasMore: true } })
    expect(loadMore(w).exists()).toBe(false)
    await w.setProps({ page: 2 })
    await loadMore(w).trigger('click')
    expect(w.emitted('more')).toHaveLength(1)
    await w.setProps({ loading: true })
    expect(loadMore(w).exists()).toBe(false)
    await w.setProps({ loading: false, error: 'boom' })
    expect(loadMore(w).exists()).toBe(false)
  })
})

describe('PynRepoList load more', () => {
  it('emits more in the plain and boxed lists', async () => {
    for (const boxed of [false, true]) {
      const w = mount(PynRepoList, { props: { repos, boxed, hasMore: true } })
      await loadMore(w).trigger('click')
      expect(w.emitted('more'), `boxed ${boxed}`).toHaveLength(1)
      await w.setProps({ busy: true })
      expect(loadMore(w).attributes('disabled')).toBeDefined()
      expect(loadMore(mount(PynRepoList, { props: { repos, boxed } })).exists()).toBe(false)
    }
  })
})

describe('PynOrgHome load more', () => {
  it('pages the repositories', async () => {
    const w = mount(PynOrgHome, { props: { repos, hasMore: true } })
    await loadMore(w).trigger('click')
    expect(w.emitted('more')).toEqual([[]])
    expect(loadMore(mount(PynOrgHome, { props: { repos } })).exists()).toBe(false)
  })
})

describe('PynProfileLayout load more', () => {
  it('names the shown list in more', async () => {
    const w = mount(PynProfileLayout, { props: { repos, starredRepos: starred, hasMore: true } })
    await loadMore(w).trigger('click')
    await w.setProps({ current: 'stars', stars: starred.length })
    await loadMore(w).trigger('click')
    expect(w.emitted('more')).toEqual([['repos'], ['starred']])
  })
})

describe('takesViewClick', () => {
  const click = (init: MouseEventInit = {}) =>
    new MouseEvent('click', { cancelable: true, button: 0, ...init })

  it('switches a link-less view in place without navigating', () => {
    const e = click()
    expect(takesViewClick(e, false)).toBe(true)
    expect(e.defaultPrevented).toBe(true)
  })

  it('lets a linked view navigate, and new-tab clicks keep the view', () => {
    const e = click()
    expect(takesViewClick(e, true)).toBe(true)
    expect(e.defaultPrevented).toBe(false)
    expect(takesViewClick(click({ ctrlKey: true }), true)).toBe(false)
    expect(takesViewClick(click({ metaKey: true }), true)).toBe(false)
    expect(takesViewClick(click({ button: 1 }), true)).toBe(false)
  })
})

describe('PynSettingsLayout select', () => {
  it('emits the clicked section', async () => {
    const w = mount(PynSettingsLayout, {
      props: {
        sections: [
          { id: 'a', label: 'A', href: '#' },
          { id: 'b', label: 'B', href: '#' },
        ],
        current: 'a',
        label: 'Views',
      },
    })
    await w.findAll('nav a')[1]!.trigger('click')
    expect(w.emitted('select')![0]![0]).toBe('b')
  })
})

describe('PynBranchesPage paging', () => {
  const filters = { yours: ['audio-pass'], active: ['level-3-rework'], stale: ['old-experiment'] }
  const now = new Date('2026-11-22T12:00:00Z')
  const make = (props: Record<string, unknown> = {}) =>
    track(
      mount(PynBranchesPage, {
        props: { branches, now, ...filters, ...props },
        attachTo: document.body,
      }),
    )
  const viewLink = (w: VueWrapper, label: string) =>
    w.findAll('nav a').find((a) => a.text() === label)!

  it('switches views in place through v-model:view and pages the shown one', async () => {
    const w = make({ hasMore: true })
    await viewLink(w, 'Stale').trigger('click')
    expect(w.emitted('update:view')).toEqual([['stale']])
    expect(w.find('nav a[aria-current=page]').text()).toBe('Stale')
    await loadMore(w).trigger('click')
    expect(w.emitted('more')).toEqual([['stale']])
  })

  it('reports the view of a linked tab too', async () => {
    const w = make({ hrefs: { yours: '/b/yours' }, view: 'all' })
    await viewLink(w, 'Yours').trigger('click')
    expect(w.emitted('update:view')).toEqual([['yours']])
  })

  it('hides Load more without hasMore, while loading or failed, and disables it while busy', async () => {
    const w = make()
    expect(loadMore(w).exists()).toBe(false)
    await w.setProps({ hasMore: true, loading: true })
    expect(loadMore(w).exists()).toBe(false)
    await w.setProps({ loading: false, error: 'boom' })
    expect(loadMore(w).exists()).toBe(false)
    await w.setProps({ error: undefined, busy: true })
    expect(loadMore(w).attributes('disabled')).toBeDefined()
  })
})

describe('PynLocksPage paging', () => {
  const make = (props: Record<string, unknown> = {}) =>
    track(
      mount(PynLocksPage, {
        props: { locks, now: locksPageNow, me: 'alice', ...props },
        attachTo: document.body,
      }),
    )

  it('switches views in place through v-model:view and pages the shown one', async () => {
    const w = make({ hasMore: true })
    await w
      .findAll('nav a')
      .find((a) => a.text() === 'Mine')!
      .trigger('click')
    expect(w.emitted('update:view')).toEqual([['mine']])
    expect(w.find('nav a[aria-current=page]').text()).toBe('Mine')
    await loadMore(w).trigger('click')
    expect(w.emitted('more')).toEqual([['mine']])
  })

  it('keeps the view on a new-tab click of a linked tab', async () => {
    const w = make({ hrefs: { stale: '/l/stale' } })
    await w
      .findAll('nav a')
      .find((a) => a.text() === 'Stale')!
      .trigger('click', { ctrlKey: true })
    expect(w.emitted('update:view')).toBeUndefined()
  })

  it('disables Load more while busy', async () => {
    const w = make({ hasMore: true, busy: true })
    expect(loadMore(w).attributes('disabled')).toBeDefined()
    expect(make().find('[data-load-more]').exists()).toBe(false)
  })
})

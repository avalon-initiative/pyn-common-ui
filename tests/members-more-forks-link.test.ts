import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { PynAccessPage, PynOrgMembers, PynRepoCollaborators, PynRepoSocial } from '../src'
import { forkMenu } from '../src/state/repo-social.state'
import { accessRoles, directRows } from '../src/stories/access-page-data'
import { orgMembers } from '../src/stories/org-data'

const more = (w: ReturnType<typeof mount>) => w.find('[data-load-more] button')

describe('PynOrgMembers load more', () => {
  const props = { members: orgMembers, self: 'alice', owner: true }

  it('shows Load more only with hasMore, and emits more', async () => {
    expect(more(mount(PynOrgMembers, { props })).exists()).toBe(false)
    const w = mount(PynOrgMembers, { props: { ...props, hasMore: true } })
    await more(w).trigger('click')
    expect(w.emitted('more')).toHaveLength(1)
  })

  it('disables it while the next page loads, leaving member changes alone', async () => {
    const w = mount(PynOrgMembers, { props: { ...props, hasMore: true, loadingMore: true } })
    expect(more(w).attributes('disabled')).toBeDefined()
    expect(more(w).text()).toBe('Loading…')
    expect(w.find('select').attributes('disabled')).toBeUndefined()
  })

  it('has none for an empty list', () => {
    const w = mount(PynOrgMembers, { props: { ...props, members: [], hasMore: true } })
    expect(more(w).exists()).toBe(false)
  })
})

describe('access page load more', () => {
  const props = {
    rows: directRows,
    count: directRows.length,
    roles: accessRoles,
    organization: 'studio',
    hasMore: true,
  }

  it('emits more from PynAccessPage and disables the button while loading more', async () => {
    const w = mount(PynAccessPage, { props })
    await more(w).trigger('click')
    expect(w.emitted('more')).toHaveLength(1)
    await w.setProps({ loadingMore: true })
    expect(more(w).attributes('disabled')).toBeDefined()
  })

  it('passes hasMore, loadingMore and more through PynRepoCollaborators', async () => {
    let asked = 0
    const w = mount(PynRepoCollaborators, { props: { ...props, onMore: () => asked++ } })
    await more(w).trigger('click')
    expect(asked).toBe(1)
    await w.setProps({ loadingMore: true })
    expect(more(w).attributes('disabled')).toBeDefined()
    await w.setProps({ hasMore: false })
    expect(more(w).exists()).toBe(false)
  })

  it('does not treat busy as loading more', () => {
    const w = mount(PynAccessPage, { props: { ...props, busy: true } })
    expect(more(w).attributes('disabled')).toBeUndefined()
  })
})

describe('fork menu View all forks', () => {
  const forks = [{ owner: 'bob', name: 'game' }]

  it('ends the menu with the link when there are more forks than listed', () => {
    const items = forkMenu({ count: 5 }, forks, undefined, { count: 5, href: '/o/r/forks' })
    expect(items[0]).toMatchObject({ label: 'Existing forks (5)' })
    expect(items.at(-1)).toMatchObject({ label: 'View all forks', href: '/o/r/forks' })
  })

  it('leaves it out when every fork is listed, or there is no page to link', () => {
    const all = forkMenu({ count: 1 }, forks, undefined, { count: 1, href: '/o/r/forks' })
    expect(all.map((i) => i.label)).not.toContain('View all forks')
    const none = forkMenu({ count: 5 }, forks, undefined, { count: 5 })
    expect(none.map((i) => i.label)).not.toContain('View all forks')
    expect(none[0]).toMatchObject({ label: 'Existing forks (5)' })
    expect(forkMenu({ count: 1 }, forks)[0]).toMatchObject({ label: 'Existing forks' })
  })

  it('shows the link without a count, and keeps it after the fork options', () => {
    const items = forkMenu({ count: 1, menu: [{ id: 'x', label: 'X' }] }, forks, undefined, {
      href: '/o/r/forks',
    })
    expect(items.map((i) => i.id).at(-1)).toBe('forks-all')
    expect(items.map((i) => i.id).indexOf('x')).toBeLessThan(items.length - 2)
  })

  it('renders from PynRepoSocial props as a link in the open menu', async () => {
    const w = mount(PynRepoSocial, {
      props: { fork: { count: 3 }, forks, forkCount: 3, forksHref: '/o/r/forks' },
      attachTo: document.body,
    })
    await w.find('button[aria-label="Fork options"]').trigger('click')
    const link = [...document.body.querySelectorAll('a')].find((a) =>
      a.textContent?.includes('View all forks'),
    )
    expect(link?.getAttribute('href')).toBe('/o/r/forks')
    w.unmount()
  })
})

describe('fork menu with a count but no listed forks', () => {
  it('does not say there are no forks', () => {
    const items = forkMenu({ count: 4 }, [], undefined, { count: 4, href: '/o/r/forks' })
    const labels = items.map((i) => i.label)
    expect(labels).not.toContain('This repository has no forks yet.')
    expect(labels).toContain('4 forks not listed here.')
    expect(labels).toContain('View all forks')
    expect(forkMenu({ count: 0 }, [], undefined, { count: 0 }).map((i) => i.label)).toContain(
      'This repository has no forks yet.',
    )
  })
})

describe('access page total', () => {
  it('shows the known total in the header until a search or filter applies', async () => {
    const w = mount(PynAccessPage, {
      props: { rows: directRows, count: directRows.length, total: 120, roles: accessRoles },
    })
    expect(w.text()).toContain('120')
    await w.setProps({ query: 'al' })
    expect(w.text()).not.toContain('120')
  })
})

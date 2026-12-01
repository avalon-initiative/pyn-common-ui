import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import { PynFilterList, PynLocksPage, PynOrgHome, PynProfileLayout, PynRepoList } from '../src'
import { locksPageLocks as locks, locksPageNow } from '../src/stories/locks-page-data'
import { repos, starred } from '../src/stories/profile-data'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const tab = (w: VueWrapper<any>, label: string) =>
  w
    .findAll('nav a')
    .find((a) => a.text().startsWith(label))
    ?.find('[data-count]')
    .text()

describe('PynProfileLayout counts', () => {
  it('takes repositoryCount over the loaded list, and the Stars count from stars', () => {
    const w = mount(PynProfileLayout, {
      props: { username: 'alice', repos, starredRepos: starred, repositoryCount: 42, stars: 9 },
    })
    expect(tab(w, 'Repositories')).toBe('42')
    expect(tab(w, 'Stars')).toBe('9')
    expect(w.text()).toContain('42 repositories')
  })

  it('falls back to the list length and the stars prop', () => {
    const w = mount(PynProfileLayout, { props: { username: 'alice', repos, stars: 3 } })
    expect(tab(w, 'Repositories')).toBe(String(repos.length))
    expect(tab(w, 'Stars')).toBe('3')
  })

  it('heads the Stars list with the stars count', () => {
    const w = mount(PynProfileLayout, {
      props: { username: 'alice', current: 'stars', starredRepos: starred, stars: 9 },
    })
    expect(w.text()).toContain('9 repositories')
  })
})

describe('PynOrgHome repositoryCount', () => {
  it('heads the repositories with the server count', () => {
    expect(mount(PynOrgHome, { props: { repos, repositoryCount: 42 } }).text()).toContain(
      '42 repositories',
    )
  })
})

describe('total in the filter list header', () => {
  it('shows the total until a search or filter applies', async () => {
    const w = mount(PynFilterList, {
      props: { count: 2, total: 40, noun: 'team', plural: 'teams' },
    })
    expect(w.find('[data-count]').text()).toContain('40 teams')
    await w.setProps({ filtered: true })
    expect(w.find('[data-count]').text()).toContain('2 teams')
  })

  it('reaches it through PynRepoList', () => {
    const w = mount(PynRepoList, { props: { repos, boxed: true, total: 42 } })
    expect(w.text()).toContain('42 repositories')
  })
})

describe('PynLocksPage heldCount', () => {
  it('counts the viewer locks from heldCount when given', () => {
    const props = { locks, now: locksPageNow, me: 'alice', lockLimit: 50 }
    expect(mount(PynLocksPage, { props: { ...props, heldCount: 12 } }).text()).toContain(
      'You hold 12 of 50 locks',
    )
    expect(mount(PynLocksPage, { props }).text()).not.toContain('You hold 12')
  })
})

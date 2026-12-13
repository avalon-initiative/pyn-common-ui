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

describe('PynLocksPage limits', () => {
  const inRepos = locks.map((l, i) => ({ ...l, repo: i % 2 ? 'studio/castle' : 'alice/game' }))
  const props = { locks: inRepos, now: locksPageNow, me: 'alice' }

  it('shows the viewer usage in each listed repository where they hold locks', () => {
    const w = mount(PynLocksPage, {
      props: { ...props, limits: { 'alice/game': 5, 'studio/castle': 1, 'other/none': 2 } },
    })
    const lines = w.findAll('[data-limit-repo]').map((l) => l.text())
    expect(lines.some((l) => l.includes('of 5 locks in alice/game'))).toBe(true)
    expect(lines.join()).not.toContain('other/none')
    expect(w.find('[aria-label="Lock limits"]').exists()).toBe(true)
  })

  it('says you and your agents when an agent of the viewer holds one', () => {
    const mineIdx = inRepos.findIndex((l) => l.owner === 'alice' && l.repo === 'alice/game')
    const withAgent = inRepos.map((l, i) => (i === mineIdx ? { ...l, agent: 'bot' } : l))
    const w = mount(PynLocksPage, {
      props: { ...props, locks: withAgent, limits: { 'alice/game': 5 }, lockLimit: 5 },
    })
    expect(w.find('[data-limit-repo]').text()).toContain('You and your agents hold')
    expect(w.find('[data-lock-usage]').text()).toContain('You and your agents hold')
  })

  it('says to release one at the limit, and is absent when signed out or without limits', () => {
    const at = mount(PynLocksPage, { props: { ...props, limits: { 'alice/game': 1 } } })
    expect(at.find('[data-limit-repo]').text()).toContain('Release one to lock another file.')
    expect(mount(PynLocksPage, { props }).find('[data-lock-limits]').exists()).toBe(false)
    const out = mount(PynLocksPage, {
      props: { ...props, me: undefined, limits: { 'alice/game': 1 } },
    })
    expect(out.find('[data-lock-limits]').exists()).toBe(false)
  })
})

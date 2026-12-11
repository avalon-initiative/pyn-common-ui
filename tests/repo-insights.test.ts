import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import {
  PynActivity,
  PynCommitActivity,
  PynContributors,
  PynLoading,
  PynLockedFiles,
  PynPageColumns,
  PynRepoAbout,
  PynRepoDetails,
  PynRepoInsights,
  ACTIVITY_LIMIT,
  PynRepoLanding,
  PynUsageMeter,
  commitActivitySince,
  commitContributors,
  commitsPerWeek,
} from '../src'
import type { Commit } from '../src'
import { byAcquired } from '../src/utils/lease'
import { busySummary, insightCommits, insightUsage } from '../src/stories/insights-data'
import { longAbout, now, repo, rootListing, summary } from '../src/stories/landing-data'

const mounted: ReturnType<typeof mount>[] = []
const make = ((c: object, o: object) => {
  const w = mount(c as never, { attachTo: document.body, ...o })
  mounted.push(w)
  return w
}) as typeof mount
afterEach(() => mounted.splice(0).forEach((w) => w.unmount()))

const DAY = 24 * 3_600_000
const commit = (daysAgo: number, name = 'jamie', extra: Partial<Commit> = {}): Commit => ({
  id: String(daysAgo),
  parents: [],
  author: { name, email: `${name}@example.com`, offset_minutes: 0 },
  created_at: new Date(now.getTime() - daysAgo * DAY).toISOString(),
  message: 'm',
  revisions: [],
  ...extra,
})

describe('insight state', () => {
  it('buckets rolling weeks by author time and drops older commits', () => {
    const authored = commit(0, 'jamie', {
      authored_at: new Date(now.getTime() - 8 * DAY).toISOString(),
    })
    const weeks = commitsPerWeek([commit(0), commit(6), commit(13), authored, commit(90)], now, 2)
    expect(weeks.map((w) => w.count)).toEqual([2, 2])
    expect(weeks[0]!.start).toBe(commitActivitySince(now, 2))
    expect(commitsPerWeek([commit(-1)], now, 2).map((w) => w.count)).toEqual([0, 1])
  })

  it('groups contributors by the current account', () => {
    const renamed = commit(1, 'old', { author_current: 'new' })
    const linked = commit(2, 'new', { author_public: { user: 'new', display_name: 'New Name' } })
    const found = commitContributors([renamed, linked, commit(3, 'zed'), commit(200, 'gone')], now)
    expect(found.map((c) => [c.account, c.commits])).toEqual([
      ['new', 2],
      ['zed', 1],
    ])
    expect(found[0]!.identity?.display_name).toBe('New Name')
  })
})

describe('PynCommitActivity', () => {
  it('states the total, labels the busiest week and gives the same data as a table', () => {
    const w = make(PynCommitActivity, {
      props: { commits: [commit(1), commit(2), commit(10)], now, weeks: 3, branch: 'main' },
    })
    expect(w.find('h2').text()).toBe('Commits per week on main')
    expect(w.find('[data-total]').text()).toBe('3 commits in the last 3 weeks')
    expect(w.findAll('[data-week]')).toHaveLength(3)
    expect(w.findAll('[data-peak]').map((p) => p.text())).toEqual(['2'])
    expect(w.findAll('tbody td').map((c) => c.text())).toEqual(['0', '1', '2'])
    expect(w.find('[data-truncated]').exists()).toBe(false)
  })

  it('draws no chart without commits and says when the load stopped early', async () => {
    const w = make(PynCommitActivity, { props: { commits: [], now } })
    expect(w.find('[data-total]').text()).toBe('0 commits in the last 12 weeks')
    expect(w.find('[data-week]').exists()).toBe(false)
    expect(w.find('table').exists()).toBe(false)
    await w.setProps({ commits: [commit(1)], truncated: true })
    expect(w.find('[data-truncated]').text()).toContain('newest 1 commit ')
  })
})

describe('PynContributors', () => {
  it('lists the busiest first and counts the rest', () => {
    const w = make(PynContributors, { props: { commits: insightCommits, now, max: 2 } })
    expect(w.findAll('li')).toHaveLength(2)
    expect(w.find('li').text()).toContain('jamie')
    expect(w.find('[data-more]').text()).toBe('and 1 more')
  })
})

describe('PynRepoInsights', () => {
  const props = { repo, summary, commits: insightCommits, usage: insightUsage, now }
  const totals = (w: ReturnType<typeof make>) =>
    w.findAll('[data-total-of]').map((t) => [t.attributes('data-total-of'), t.text()])

  it('lays out headline numbers and panels, with no About', () => {
    const w = make(PynRepoInsights, { props })
    const made = insightCommits.length
    expect(totals(w)).toEqual([
      ['commits', `${made}commits in 12 weeks`],
      ['authors', '3contributors in 12 weeks'],
      ['files', '5files'],
      ['locks', '2active locks'],
      ['stored', '7.5 GBstored'],
    ])
    expect(w.findComponent(PynRepoAbout).exists()).toBe(false)
    expect(w.find('aside').exists()).toBe(false)
    expect(w.findComponent(PynRepoDetails).props('heading')).toBe(true)
    expect(w.findComponent(PynCommitActivity).props('branch')).toBe(summary.default_branch)
    expect(w.findComponent(PynContributors).find('h2').text()).toBe('Commits by contributor')
    expect(w.findComponent(PynLockedFiles).props()).toMatchObject({ max: 5, order: 'expiry' })
    expect(w.findComponent(PynActivity).findAll('li')).toHaveLength(3)
    expect(w.findComponent(PynUsageMeter).props()).toMatchObject({
      used: insightUsage.stored_bytes + insightUsage.lfs_bytes,
      limit: insightUsage.storage_cap,
    })
  })

  it('keeps the lists short whatever it is given', () => {
    const w = make(PynRepoInsights, {
      props: { ...props, summary: busySummary, activityMax: 1000, commitsTruncated: true },
    })
    expect(w.findComponent(PynActivity).findAll('li')).toHaveLength(ACTIVITY_LIMIT)
    expect(w.findComponent(PynLockedFiles).findAll('li')).toHaveLength(5)
    expect(totals(w)[0]![1]).toBe(`${insightCommits.length}+commits in 12 weeks`)
    expect(w.findComponent(PynActivity).find('li').text()).toContain(busySummary.activity[0]!.path)
  })

  it('reads as loading until data arrives and leaves Storage out without usage', () => {
    const w = make(PynRepoInsights, { props: { repo } })
    expect(w.findAllComponents(PynLoading)).toHaveLength(2)
    expect(w.find('[data-total-of]').exists()).toBe(false)
    expect(w.find('[data-storage]').exists()).toBe(false)
    expect(w.find('[data-stack]').exists()).toBe(false)
    expect(w.findComponent(PynRepoDetails).exists()).toBe(false)
  })

  it('shows each load error in place', () => {
    const w = make(PynRepoInsights, {
      props: { repo, summaryError: 'no summary', commitsError: 'no commits', usageError: 'no use' },
    })
    expect(w.findAll('[role=alert]').map((a) => a.text())).toEqual([
      'no commits',
      'no summary',
      'no use',
    ])
    expect(w.findComponent(PynContributors).exists()).toBe(false)
    expect(w.findComponent(PynLoading).exists()).toBe(false)
  })
})

describe('repository home side column', () => {
  const props = {
    repo,
    path: '',
    listing: rootListing,
    summary,
    about: longAbout,
    commits: insightCommits,
    now,
  }
  const side = (w: ReturnType<typeof make>) => w.find('aside[aria-label="Repository summary"]')

  it('holds About, locks, contributors and languages in that order, and nothing else', () => {
    const w = make(PynRepoLanding, { props })
    expect(w.findComponent(PynPageColumns).props('sticky')).toBe(false)
    expect(
      side(w)
        .findAll('h2')
        .map((h) => h.text()),
    ).toEqual(['About', 'Locked files', 'Contributors', 'Languages'])
    expect(side(w).findAll('[aria-label="Topics"] li')).toHaveLength(20)
    expect(w.findComponent(PynRepoDetails).exists()).toBe(false)
    expect(w.findComponent(PynActivity).exists()).toBe(false)
    expect(w.findComponent(PynContributors).findAll('[aria-hidden=true] span')).toHaveLength(0)
    expect(w.findComponent(PynContributors).text()).not.toContain('commits')
  })

  it('lists the five newest locks, untimed last, and links to the rest', () => {
    const locks = Array.from({ length: 7 }, (_, i) => ({
      path: `f${i}`,
      acquired_at: `2026-10-0${i + 1}T00:00:00Z`,
    }))
    const w = make(PynRepoLanding, {
      props: { ...props, summary: { ...summary, locks: [{ path: 'untimed' }, ...locks] } },
    })
    const list = w.findComponent(PynLockedFiles)
    expect(list.findAll('li').map((li) => li.find('span').text())).toEqual([
      'f6',
      'f5',
      'f4',
      'f3',
      'f2',
    ])
    expect(list.find('a').text()).toBe('View all (8)')
    expect(list.find('a').attributes('href')).toBe('/acme/castle-quest/locks')
    expect(byAcquired({}, locks[0]!)).toBeGreaterThan(0)
  })

  it('shows About above the toolbar too, with the languages only once', () => {
    const w = make(PynRepoLanding, { props })
    expect(w.findAllComponents(PynRepoAbout)).toHaveLength(2)
    expect(w.findAll('[data-languages]')).toHaveLength(1)
  })

  it('says contributors are loading, failed or cut short, and leaves them out otherwise', async () => {
    const w = make(PynRepoLanding, { props: { ...props, commits: null } })
    expect(side(w).findComponent(PynLoading).exists()).toBe(true)
    await w.setProps({ commitsError: 'no commits' })
    expect(side(w).find('[role=alert]').text()).toBe('no commits')
    await w.setProps({ commitsError: undefined, commits: insightCommits, commitsTruncated: true })
    expect(side(w).find('[data-truncated]').text()).toContain(`${insightCommits.length} commits`)
    await w.setProps({ commits: undefined })
    expect(w.findComponent(PynContributors).exists()).toBe(false)
  })

  it('has no side column without data', () => {
    const w = make(PynRepoLanding, { props: { repo, path: '' } })
    expect(w.find('aside').exists()).toBe(false)
  })

  it('edits About: the pencil opens the dialog, save and cancel are forwarded', async () => {
    const w = make(PynRepoLanding, {
      props: {
        ...props,
        about: { description: 'Hi', canEdit: true },
        'onUpdate:aboutEditing': (v: boolean) => w.setProps({ aboutEditing: v }),
      },
    })
    const pencil = w.findAll('[data-about-edit]')[1]!
    await pencil.trigger('click')
    await flushPromises()
    const dialog = () => document.querySelector<HTMLElement>('[role=dialog]')
    expect(document.querySelectorAll('[role=dialog]')).toHaveLength(1)
    expect(dialog()!.contains(document.activeElement)).toBe(true)
    dialog()!.querySelector('form')!.requestSubmit()
    await flushPromises()
    expect(w.emitted('aboutSave')![0]![0]).toEqual({ description: 'Hi', topics: [], links: [] })
    ;(dialog()!.querySelector('footer button') as HTMLButtonElement).click()
    await flushPromises()
    expect(w.emitted('aboutCancel')).toHaveLength(1)
    expect(dialog()).toBeNull()
    expect(document.activeElement).toBe(pencil.element)
  })
})

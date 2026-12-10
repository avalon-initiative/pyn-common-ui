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
  PynRepoLanding,
  PynUsageMeter,
  commitActivitySince,
  commitContributors,
  commitsPerWeek,
} from '../src'
import type { Commit } from '../src'
import { insightCommits, insightUsage } from '../src/stories/insights-data'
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

  it('composes the views and the repository details column', () => {
    const w = make(PynRepoInsights, { props: { ...props, about: longAbout } })
    expect(w.findComponent(PynPageColumns).props('sticky')).toBe(false)
    const side = w.find('aside[aria-label="Repository details"]')
    expect(side.findComponent(PynRepoAbout).exists()).toBe(true)
    expect(side.findComponent(PynRepoDetails).exists()).toBe(true)
    expect(w.findComponent(PynCommitActivity).props('branch')).toBe(summary.default_branch)
    expect(w.findComponent(PynContributors).exists()).toBe(true)
    expect(w.findComponent(PynLockedFiles).props('max')).toBe(10)
    expect(w.findComponent(PynActivity).props('max')).toBe(10)
    expect(w.findComponent(PynUsageMeter).props()).toMatchObject({
      used: insightUsage.stored_bytes + insightUsage.lfs_bytes,
      limit: insightUsage.storage_cap,
    })
  })

  it('reads as loading until data arrives and leaves Storage out without usage', () => {
    const w = make(PynRepoInsights, { props: { repo } })
    expect(w.findAllComponents(PynLoading)).toHaveLength(2)
    expect(w.find('[data-pair]').exists()).toBe(false)
    expect(w.find('[data-storage]').exists()).toBe(false)
    expect(w.findComponent(PynRepoDetails).exists()).toBe(false)
  })

  it('shows each load error in place', () => {
    const w = make(PynRepoInsights, {
      props: { repo, summaryError: 'no summary', commitsError: 'no commits', usageError: 'no use' },
    })
    expect(w.findAll('[role=alert]').map((a) => a.text())).toEqual([
      'no commits',
      'no use',
      'no summary',
    ])
    expect(w.findComponent(PynContributors).exists()).toBe(false)
    expect(w.findComponent(PynLoading).exists()).toBe(false)
  })

  it('edits About: the pencil opens the dialog, save and cancel are forwarded', async () => {
    const w = make(PynRepoInsights, {
      props: {
        ...props,
        about: { description: 'Hi', canEdit: true },
        'onUpdate:aboutEditing': (v: boolean) => w.setProps({ aboutEditing: v }),
      },
    })
    const pencil = w.find('[data-about-edit]')
    await pencil.trigger('click')
    await flushPromises()
    const dialog = () => document.querySelector<HTMLElement>('[role=dialog]')
    expect(dialog()!.contains(document.activeElement)).toBe(true)
    dialog()!.querySelector('form')!.requestSubmit()
    await flushPromises()
    expect(w.emitted('aboutSave')![0][0]).toEqual({ description: 'Hi', topics: [], links: [] })
    ;(dialog()!.querySelector('footer button') as HTMLButtonElement).click()
    await flushPromises()
    expect(w.emitted('aboutCancel')).toHaveLength(1)
    expect(dialog()).toBeNull()
    expect(document.activeElement).toBe(pencil.element)
  })
})

describe('repository home', () => {
  it('is the files and README only', () => {
    const w = make(PynRepoLanding, {
      props: {
        repo,
        path: '',
        listing: rootListing,
        summary,
        readme: { name: 'README.md', path: 'README.md', text: '# Castle' },
      },
    })
    expect(w.find('aside').exists()).toBe(false)
    expect(w.find('section[aria-label=About]').exists()).toBe(false)
    expect(w.text()).not.toContain('Repository details')
    expect(w.text()).not.toContain('Locked files')
    expect(w.text()).not.toContain('Recent activity')
    expect(w.find('section[aria-label=README]').exists()).toBe(true)
  })
})

import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { PynBranchList, PynBranchesPage, availableViews, branchGroups } from '../src'
import { branchesPageBranches as branches } from '../src/stories/branches-page-data'

const now = new Date('2026-11-22T12:00:00Z')
const make = (props: Record<string, unknown> = {}) =>
  mount(PynBranchesPage, { props: { branches, now, ...props }, attachTo: document.body })

describe('branches page state', () => {
  it('offers only the views it can compute', () => {
    expect(availableViews({})).toEqual(['branches', 'all'])
    expect(availableViews({ yours: [], stale: [] })).toEqual(['branches', 'yours', 'stale', 'all'])
  })

  it('puts the default branch alone in its own group', () => {
    const g = branchGroups(branches, 'branches', '', {}, 'main')
    expect(g.map((x) => x.id)).toEqual(['default', 'other'])
    expect(g[0].rows.map((b) => b.name)).toEqual(['main'])
  })

  it('splits yours and active, without repeating a branch', () => {
    const g = branchGroups(
      branches,
      'branches',
      '',
      { yours: ['audio-pass'], active: ['audio-pass', 'level-3-rework'] },
      'main',
    )
    expect(g.map((x) => [x.id, x.rows.map((b) => b.name)])).toEqual([
      ['default', ['main']],
      ['yours', ['audio-pass']],
      ['active', ['level-3-rework']],
    ])
  })

  it('ends the default view with the stale branches not shown above, folded', () => {
    const g = branchGroups(
      branches,
      'branches',
      '',
      { yours: ['audio-pass'], active: [], stale: ['audio-pass', 'old-experiment'] },
      'main',
    )
    expect(g.map((x) => [x.id, x.rows.map((b) => b.name), !!x.collapsed])).toEqual([
      ['default', ['main'], false],
      ['yours', ['audio-pass'], false],
      ['stale', ['old-experiment'], true],
    ])
    expect(branchGroups(branches, 'stale', '', { stale: ['old-experiment'] })[0].collapsed).toBe(
      undefined,
    )
  })

  it('filters by name, case-insensitively', () => {
    const g = branchGroups(branches, 'all', ' LEVEL ', {}, 'main')
    expect(g[0].rows.map((b) => b.name)).toEqual(['level-3-rework'])
  })
})

describe('PynBranchesPage', () => {
  it('shows only Branches and All without server metadata', () => {
    const links = make().findAll('nav a')
    expect(links.map((l) => l.text())).toEqual(['Branches', 'All'])
  })

  it('adds the filter views when their lists are given and marks the open one', () => {
    const w = make({ yours: ['audio-pass'], active: [], stale: [], view: 'yours' })
    expect(w.findAll('nav a').map((l) => l.text())).toEqual([
      'Branches',
      'Yours',
      'Active',
      'Stale',
      'All',
    ])
    expect(w.find('nav a[aria-current=page]').text()).toBe('Yours')
    expect(w.findAll('tbody tr')).toHaveLength(1)
  })

  it('renders columns, the default marker and counts', () => {
    const w = make({ defaultBranch: 'main' })
    expect(w.findAll('th').map((h) => h.text())).toContain('Behind')
    const rows = w.findAll('tbody tr')
    expect(rows[0].text()).toContain('Default')
    expect(rows[1].find('[data-behind]').text()).toBe('1')
    expect(rows[1].find('[data-ahead]').text()).toBe('4')
    expect(rows[1].text()).toContain('2 days ago')
  })

  it('folds the stale group until opened or searched', async () => {
    const w = make({ yours: [], active: ['audio-pass'], stale: ['old-experiment'] })
    const fold = w.find('details[data-collapsed]')
    expect(fold.find('summary h3').text()).toBe('Stale branches 1')
    expect(fold.attributes('open')).toBeUndefined()
    expect(fold.text()).toContain('old-experiment')
    await w.find('input[type=search]').setValue('old')
    expect(w.find('details[data-collapsed]').attributes('open')).toBeDefined()
  })

  it('names the author beside the updated time', () => {
    const rows = make().findAll('tbody tr')
    expect(rows[1].find('[data-author]').text()).toBe('alice')
    expect(rows[1].find('[data-author]').attributes('title')).toBe('Alice Rivera')
    expect(rows[4].find('[data-author]').exists()).toBe(false)
  })

  it('emits newBranch, delete and copy', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    const w = make({ canDelete: true })
    await w.find('button[class*=create]').trigger('click')
    expect(w.emitted('newBranch')).toHaveLength(1)
    await w.find('button[aria-label="Delete branch audio-pass"]').trigger('click')
    expect(w.emitted('delete')).toEqual([['audio-pass']])
    await w.find('button[aria-label="Copy branch name audio-pass"]').trigger('click')
    await new Promise((r) => setTimeout(r))
    expect(writeText).toHaveBeenCalledWith('audio-pass')
    expect(w.emitted('copy')).toEqual([['audio-pass']])
    vi.unstubAllGlobals()
  })

  it('hides delete without permission and never offers it for the default branch', () => {
    expect(make().find('button[aria-label^="Delete branch"]').exists()).toBe(false)
    expect(make({ canDelete: true }).find('button[aria-label="Delete branch main"]').exists()).toBe(
      false,
    )
    expect(make({ canCreate: false }).find('button[class*=create]').exists()).toBe(false)
  })

  it('searches and explains an empty result', async () => {
    const w = make()
    await w.find('input[type=search]').setValue('audio')
    expect(w.findAll('tbody tr').map((r) => r.text())).toHaveLength(1)
    await w.find('input[type=search]').setValue('zzz')
    expect(w.text()).toContain('No matching branches')
  })

  it('shows loading and error states', () => {
    expect(make({ loading: true }).find('[role=status]').exists()).toBe(true)
    expect(make({ error: 'boom' }).find('[role=alert]').text()).toBe('boom')
  })
})

describe('PynBranchList pull requests', () => {
  const list = (branches: object[]) =>
    mount(PynBranchList, { props: { branches: branches as never } })

  it('looks as before without pull data', () => {
    const w = list([{ name: 'topic' }])
    expect(w.find('[data-pull]').exists()).toBe(false)
  })

  it('shows the number as a link with the state chip and draft', () => {
    const w = list([
      { name: 'a', pull: { number: 12, state: 'open', href: '/p/12' } },
      { name: 'b', pull: { number: 13, state: 'open', draft: true } },
    ])
    const pulls = w.findAll('[data-pull]')
    expect(pulls[0]!.find('a').attributes('href')).toBe('/p/12')
    expect(pulls[0]!.text()).toContain('#12')
    expect(pulls[0]!.text()).toContain('Open')
    expect(pulls[1]!.find('a').exists()).toBe(false)
    expect(pulls[1]!.text()).toContain('Draft')
  })
})

describe('PynBranchesPage pull requests', () => {
  const withPulls = [
    { name: 'main', isDefault: true },
    { name: 'open-one', ahead: 1, behind: 0, pull: { number: 12, state: 'open', href: '/p/12' } },
    { name: 'done', ahead: 0, behind: 2, pull: { number: 7, state: 'merged' } },
  ]
  const page = (props = {}) =>
    mount(PynBranchesPage, {
      props: { branches: withPulls as never, defaultBranch: 'main', canDelete: true, ...props },
    })

  it('has no pull request column without the data', () => {
    const w = page({
      branches: [
        { name: 'main', isDefault: true },
        { name: 'x', ahead: 1 },
      ],
    })
    expect(w.text()).not.toContain('Pull request')
    expect(w.find('[data-pull]').exists()).toBe(false)
  })

  it('adds a column with the number, link and state, and a copy under the name for phones', () => {
    const w = page()
    expect(w.find('th').text()).toBe('Branch')
    expect(w.text()).toContain('Pull request')
    const cells = w.findAll('[data-pull]')
    expect(cells).toHaveLength(2)
    expect(cells[0]!.find('a').attributes('href')).toBe('/p/12')
    expect(cells[0]!.text()).toContain('Open')
    expect(w.findAll('[data-pull-inline]')).toHaveLength(2)
  })

  it('marks a merged branch and makes Delete its main action', async () => {
    const w = page()
    const row = w.find('tr[data-merged]')
    expect(row.text()).toContain('Merged')
    const del = row.find('[data-delete-main]')
    expect(del.text()).toBe('Delete')
    await del.trigger('click')
    expect(w.emitted('delete')![0]).toEqual(['done'])
    expect(w.findAll('[data-delete-main]')).toHaveLength(1)
  })

  it('keeps the icon Delete on other branches and none when read-only', () => {
    const w = page()
    expect(w.findAll('[aria-label="Delete branch open-one"]')).toHaveLength(1)
    expect(page({ canDelete: false }).find('[data-delete-main]').exists()).toBe(false)
  })
})

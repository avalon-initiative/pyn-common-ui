import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { PynAccessPage, PynActivity, PynDashboardActivity } from '../src'
import { accessRoles, directRows } from '../src/stories/access-page-data'
import { now, repoActivity } from '../src/stories/dashboard-data'

const checkin = (id: number, at: string, over: Record<string, unknown> = {}) => ({
  ...repoActivity[1]!,
  id,
  at,
  actor: 'harper',
  action: 'checkin',
  path: 'art/hero.png',
  detail: `r${id}: edit (push)`,
  ...over,
})
const pushed = [checkin(2, '2026-10-08T10:00:01Z'), checkin(1, '2026-10-08T10:00:00Z')]

describe.each([
  ['PynActivity', PynActivity, 'li'],
  ['PynDashboardActivity', PynDashboardActivity, '[data-activity]'],
])('%s check-ins', (_, component, row) => {
  const rows = (entries: unknown[]) =>
    mount(component, { props: { entries, now } as never }).findAll(row)

  it('lists the revisions of one push once, with their count', () => {
    const found = rows(pushed)
    expect(found).toHaveLength(1)
    expect(found[0]!.text()).toContain('(2 revisions)')
  })

  it.each([
    ['another time', { at: '2026-10-08T09:00:00Z' }],
    ['another path', { path: 'art/other.png' }],
    ['another account', { actor: 'bob' }],
    ['another action', { action: 'restore' }],
  ])('keeps a check-in at %s apart', (_, over) => {
    const found = rows([pushed[0], checkin(1, '2026-10-08T10:00:00Z', over)])
    expect(found).toHaveLength(2)
    expect(found[0]!.text()).not.toContain('revisions')
  })

  it('groups across the check-ins of other paths in the same push', () => {
    const other = checkin(3, '2026-10-08T10:00:01Z', { path: 'readme.md' })
    expect(rows([pushed[0], other, pushed[1]])).toHaveLength(2)
  })
})

describe('commit ids in dashboard activity', () => {
  const a = 'c9683a'.padEnd(64, '0')
  const b = 'f283f2'.padEnd(64, '1')

  it('shortens each id and links it to its commit', () => {
    const entry = {
      ...repoActivity[0]!,
      owner: 'studio',
      name: 'game',
      action: 'branch_merged',
      path: null,
      detail: `${a} into main (fast-forward to ${b})`,
    }
    const w = mount(PynDashboardActivity, { props: { entries: [entry], now } })
    expect(w.text()).not.toContain(a)
    expect(w.text()).toContain(`${a.slice(0, 10)} into main (fast-forward to ${b.slice(0, 10)})`)
    const links = w.findAll('a[href*="/commit/"]')
    expect(links.map((l) => l.attributes('href'))).toEqual([
      `/studio/game/commit/${a}`,
      `/studio/game/commit/${b}`,
    ])
    expect(links[0]!.attributes('title')).toBe(a)
    expect(links[0]!.attributes('aria-label')).toBe(`Commit ${a.slice(0, 10)}`)
  })
})

describe('access list count', () => {
  const people = directRows.filter((r) => r.kind === 'person')
  const teams = directRows.filter((r) => r.kind === 'team')
  const header = (rows: typeof directRows, over: Record<string, unknown> = {}) =>
    mount(PynAccessPage, {
      props: { rows, count: rows.length, roles: accessRoles, organization: 'studio', ...over },
    })
      .find('[data-count] [aria-live]')
      .text()

  it('names what the list holds', () => {
    expect(header(teams.slice(0, 1))).toBe('1 team')
    expect(header(people.slice(0, 1))).toBe('1 person')
    expect(header(directRows)).toBe(`${directRows.length} people and teams`)
    expect(header([people[0]!, teams[0]!], { count: 2 })).toBe('2 people and teams')
    expect(header([])).toBe('0 people and teams')
  })

  it('trusts the type filter, and not one page of a longer list', () => {
    expect(header([], { count: 0, type: 'team' })).toBe('0 teams')
    expect(header(teams.slice(0, 1), { count: 40 })).toBe('40 people and teams')
    expect(header(teams.slice(0, 1), { count: 40, type: 'team' })).toBe('40 teams')
  })

  it('counts people alone for a repository without an organization', () => {
    expect(header([], { organization: undefined })).toBe('0 people')
  })
})

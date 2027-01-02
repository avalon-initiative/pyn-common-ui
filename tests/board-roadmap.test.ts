import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { PynBoardRoadmap } from '../src'
import { timeline } from '../src/state/board-roadmap.state'
import { roadmapSprints, tableFields, tableRows } from '../src/stories/board-table-data'

const wrappers: { unmount: () => void }[] = []
afterEach(() => wrappers.splice(0).forEach((w) => w.unmount()))

function roadmap(props: Record<string, unknown> = {}) {
  const w = mount(PynBoardRoadmap, {
    props: { rows: tableRows, sprints: roadmapSprints, today: '2027-01-08', ...props },
  })
  wrappers.push(w)
  return w
}
const row = (w: ReturnType<typeof roadmap>, id: string) => w.find(`tr[data-row="${id}"]`)

describe('roadmap timeline', () => {
  const sprint = (number: number, startsOn: string | null, endsOn: string | null) => ({
    number,
    title: `S${number}`,
    startsOn,
    endsOn,
  })

  it('places sprints by their dates, leaving gaps and dropping undated ones', () => {
    const line = timeline(
      [
        sprint(2, '2027-01-21', '2027-01-30'),
        sprint(1, '2027-01-01', '2027-01-10'),
        sprint(3, null, null),
      ],
      '2027-03-01',
    )
    expect(line.columns.map((c) => [c.number, c.left, c.width])).toEqual([
      [1, 0, (10 / 30) * 100],
      [2, (20 / 30) * 100, (10 / 30) * 100],
    ])
    expect(line.today).toBeNull()
  })

  it('keeps headings of overlapping sprints apart', () => {
    const line = timeline(
      [sprint(1, '2027-01-01', '2027-01-10'), sprint(2, '2027-01-06', '2027-01-10')],
      '2027-01-01',
    )
    expect(line.columns[0]).toMatchObject({ width: 100, headWidth: 50 })
    expect(line.today).toBe(5)
  })
})

describe('PynBoardRoadmap', () => {
  it('draws a bar with its dates for a row in a dated sprint only', () => {
    const w = roadmap()
    expect(row(w, 'web#12').find('[data-test="bar"]').text()).toContain(
      'Scheduled in Sprint 1, Jan 02 2027 to Jan 15 2027',
    )
    expect(row(w, 'web#23').find('[data-test="bar"]').exists()).toBe(false)
    expect(row(w, 'web#23').text()).toContain('No dated sprint')
  })

  it('marks today only inside the sprints', () => {
    expect(roadmap().find('[data-test="today"]').text()).toContain('Today, Jan 08 2027')
    expect(roadmap({ today: '2026-01-01' }).find('[data-test="today"]').exists()).toBe(false)
  })

  it('asks to open an item, with no title editor', async () => {
    const w = roadmap()
    expect(w.find('[aria-label^="Edit title"]').exists()).toBe(false)
    await row(w, 'web#14').find('[data-test="open"]').trigger('click')
    expect(w.emitted('open')).toEqual([['web#14']])
  })

  it('shows group rows for the grouped field', () => {
    const view = { order: [], hidden: [], sort: null, group: 'status' }
    const w = roadmap({ fields: tableFields, view })
    expect(w.findAll('th[scope="rowgroup"]').length).toBeGreaterThan(1)
  })
})

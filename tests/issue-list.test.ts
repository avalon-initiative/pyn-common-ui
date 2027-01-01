import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { PynIssueList, PynLabelChip } from '../src'
import { chooseFilter } from './pick-helpers'
import { labelColors } from '../src/state/issue.state'
import { issueLabels, issueList } from '../src/stories/issue-data'
import { now } from '../src/stories/landing-data'
import { contrastRatio } from '../src/utils/color'

const props = { issues: issueList, count: 5, counts: { open: 3, closed: 2 }, now }

describe('PynLabelChip', () => {
  it('keeps AA contrast for any label colour', () => {
    for (let v = 0; v <= 0xffffff; v += 0x050709) {
      const c = labelColors(v.toString(16).padStart(6, '0'))!
      expect(contrastRatio(c.backgroundColor, c.color)).toBeGreaterThanOrEqual(4.5)
    }
  })

  it('shows the name and description, neutral for a bad colour, a link with href', () => {
    const w = mount(PynLabelChip, {
      props: { name: 'bug', color: 'red', description: 'Broken', href: '#bug' },
    })
    expect(w.text()).toBe('bug')
    expect(w.attributes()).toMatchObject({ title: 'Broken', href: '#bug' })
    expect(w.attributes('style')).toBeUndefined()
  })
})

describe('PynIssueList', () => {
  it('says how each issue stands and marks the team-only ones', () => {
    const rows = mount(PynIssueList, { props }).findAll('[data-issue]')
    expect(rows[0]!.text()).toContain('Open issue')
    expect(rows[0]!.text()).toContain('#51 opened')
    expect(rows[3]!.text()).toContain('closed as completed')
    expect(rows[4]!.text()).toContain('closed as not planned')
    expect(rows.map((r) => r.find('[data-internal]').exists())).toEqual([
      false,
      true,
      false,
      false,
      false,
    ])
  })

  it('names assignees and counts comments only when there are any', () => {
    const rows = mount(PynIssueList, { props }).findAll('[data-issue]')
    expect(rows[0]!.find('[data-assignees]').text()).toContain('Assigned to jamie, alex, sam, kim')
    expect(rows[0]!.text()).toContain('+1')
    expect(rows[0]!.text()).toContain('4 comments')
    expect(rows[2]!.find('[data-assignees]').exists()).toBe(false)
    expect(rows[2]!.text()).not.toContain('comment')
  })

  it('reports status, label and other filters', async () => {
    const sort = {
      id: 'sort',
      label: 'Sort',
      value: 'new',
      options: [{ value: 'new', label: 'N' }],
    }
    const w = mount(PynIssueList, { props: { ...props, labels: issueLabels, controls: [sort] } })
    await w.find('[data-status-tab="closed"]').trigger('click')
    await w.find('button[aria-label="Filter by label bug"]').trigger('click')
    await chooseFilter(w, 'label', issueLabels.find((l) => l.id === 2)!.name)
    await chooseFilter(w, 'label', 'All Labels')
    await chooseFilter(w, 'sort', 'N')
    expect(w.emitted('update:status')).toEqual([['closed']])
    expect(w.emitted('selectLabel')).toEqual([[1], [2], [null]])
    expect(w.emitted('control')).toEqual([['sort', 'new']])
  })

  it('tells an empty repository from an empty filter', () => {
    const empty = { ...props, issues: [], count: 0 }
    expect(mount(PynIssueList, { props: empty }).text()).toContain('No issues')
    const filtered = mount(PynIssueList, { props: { ...empty, selectedLabel: 1 } })
    expect(filtered.text()).toContain('No matches')
  })

  it('takes the wording for epics', () => {
    const w = mount(PynIssueList, { props: { ...props, kind: 'epic', newHref: '/new' } })
    expect(w.text()).toContain('5 epics')
    expect(w.text()).toContain('New epic')
    expect(w.find('input').attributes('aria-label')).toBe('Search epics')
    expect(w.find('ul').attributes('aria-label')).toBe('Epics')
    expect(w.find('[data-issue]').text()).toContain('Open epic')
    const empty = mount(PynIssueList, {
      props: { ...props, kind: 'epic', issues: [], count: 0 },
    })
    expect(empty.text()).toContain('No epics')
    expect(empty.text()).toContain('Epics opened in this repository')
    expect(empty.text().toLowerCase()).not.toContain('issue')
  })
})

import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { PynIssueList, PynIssuePage, PynMilestoneList, PynSubIssues, parseIssueRef } from '../src'
import { issue, issueList, milestones, subIssues } from '../src/stories/issue-data'
import { now } from '../src/stories/landing-data'

const repo = { owner: 'acme', name: 'castle-quest' }

describe('parseIssueRef', () => {
  it('reads issues here and elsewhere, never a pull request', () => {
    const read = (text: string) => parseIssueRef(text, 'acme', 'castle-quest')
    expect(read(' #12 ')).toEqual({ ...repo, number: 12 })
    expect(read('12')).toEqual({ ...repo, number: 12 })
    expect(read('a.b/c-d#3')).toEqual({ owner: 'a.b', name: 'c-d', number: 3 })
    for (const bad of ['!12', 'acme/engine!3', '#0', 'engine#3', 'a/b/c#1', 'twelve', ''])
      expect(read(bad)).toBeNull()
  })
})

describe('PynSubIssues', () => {
  const panel = (more: Record<string, unknown> = {}) =>
    mount(PynSubIssues, { props: { items: subIssues, ...repo, ...more } })

  it('counts the listed issues and names the repository only for others', () => {
    const w = panel()
    expect(w.find('[data-progress]').text()).toBe('1 of 3 closed')
    expect(w.text()).toContain('#40')
    expect(w.text()).not.toContain('acme/castle-quest#')
    expect(w.text()).toContain('acme/engine#7')
    expect(w.find('button').exists()).toBe(false)
  })

  it('reports moves against the neighbouring issue, and removals', async () => {
    const w = panel({ canEdit: true })
    const at = (number: number) => ({ ...repo, number })
    await w.find('button[aria-label="Move #33 up"]').trigger('click')
    await w.find('button[aria-label="Move #33 down"]').trigger('click')
    await w.find('button[aria-label="Remove sub-issue acme/engine#7"]').trigger('click')
    expect(w.emitted('move')).toEqual([
      [{ issue: at(33), after: null }],
      [{ issue: at(33), after: { owner: 'acme', name: 'engine', number: 7 } }],
    ])
    expect(w.emitted('remove')).toEqual([[{ owner: 'acme', name: 'engine', number: 7 }]])
    expect(w.find('button[aria-label="Move #40 up"]').attributes('disabled')).toBeDefined()
  })

  it('adds only a readable reference', async () => {
    const w = panel({ canEdit: true, adding: true, reference: '!4' })
    await w.find('form').trigger('submit')
    expect(w.emitted('add')).toBeUndefined()
    expect(w.text()).toContain('Enter an issue as #12')
    await w.find('input').setValue('acme/engine#9')
    await w.find('form').trigger('submit')
    expect(w.emitted('add')).toEqual([[{ owner: 'acme', name: 'engine', number: 9 }]])
  })
})

describe('PynIssuePage sub-issues and milestone', () => {
  const page = (more: Record<string, unknown> = {}) =>
    mount(PynIssuePage, { props: { issue, ...repo, now, ...more } })

  it('links the parent and shows the panel only with something to show', () => {
    expect(page().find('[data-parent]').text()).toContain('Sub-issue of #48 Plan the lighting')
    expect(page().text()).not.toContain('Sub-issues')
    expect(page({ canCreateSubIssue: true }).find('[data-create]').exists()).toBe(true)
  })

  it('sets and clears the milestone only when allowed', async () => {
    expect(page({ milestones }).find('[aria-label="Edit milestone"]').exists()).toBe(false)
    const w = page({ milestones, canMilestone: true })
    const pick = async (at: number) => {
      await w.find('button[aria-label="Edit milestone"]').trigger('click')
      const items = w.findAll('[data-section="milestone"] [role="menuitemradio"]')
      expect(items.map((i) => i.text().replace('✓', ''))).toEqual(['Vertical slice', 'Art pass'])
      await items[at]!.trigger('click')
    }
    await pick(0)
    await pick(1)
    expect(w.emitted('setMilestone')).toEqual([[null], [2]])
  })
})

describe('PynMilestoneList', () => {
  const list = (more: Record<string, unknown> = {}) =>
    mount(PynMilestoneList, {
      props: { milestones, counts: { open: 2, closed: 1 }, now, ...more },
    })

  it('shows progress and due dates, flagging only open overdue ones', () => {
    const rows = list().findAll('[data-milestone]')
    expect(rows[0]!.find('[data-numbers]').text()).toContain('62% complete')
    expect(rows[0]!.find('[data-due]').text()).toBe('Due by Dec 01 2026')
    expect(rows[1]!.find('[data-due]').text()).toBe('Overdue, due by Jan 15 2026')
    expect(rows[2]!.find('[data-due]').text()).toBe('No due date')
    expect(list().find('[data-new-milestone]').exists()).toBe(false)
    expect(list().find('[data-delete]').exists()).toBe(false)
  })

  it('creates with a title, and closes the form once the save shows', async () => {
    const w = list({ canEdit: true, editing: 'new' })
    await w.find('form').trigger('submit')
    expect(w.emitted('create')).toBeUndefined()
    await w.find('input').setValue(' Beta ')
    await w.find('input[type="date"]').setValue('2026-10-01')
    await w.find('form').trigger('submit')
    expect(w.emitted('create')).toEqual([[{ title: 'Beta', description: '', dueOn: '2026-10-01' }]])
    await w.setProps({ counts: { open: 3, closed: 1 } })
    await flushPromises()
    expect(w.emitted('update:editing')).toEqual([[null]])
  })
})

describe('PynIssueList milestones', () => {
  it('filters by milestone from the select and the row', async () => {
    const w = mount(PynIssueList, {
      props: { issues: issueList, count: 5, counts: { open: 3, closed: 2 }, milestones, now },
    })
    const select = w.find('select[aria-label="Milestone"]')
    await select.setValue('none')
    await select.setValue('2')
    await select.setValue('')
    await w.find('button[aria-label="Filter by milestone Vertical slice"]').trigger('click')
    expect(w.emitted('selectMilestone')).toEqual([['none'], [2], [null], [3]])
  })
})

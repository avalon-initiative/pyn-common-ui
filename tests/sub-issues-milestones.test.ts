import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import {
  PynIssueForm,
  PynIssueList,
  PynIssuePage,
  PynMilestoneList,
  PynMyWorkList,
  PynSubIssues,
  parseIssueRef,
} from '../src'
import { myIssues } from '../src/stories/my-work-data'
import { issue, issueList, milestones, orgMilestone, subIssues } from '../src/stories/issue-data'
import { now } from '../src/stories/landing-data'
import { chooseFilter } from './pick-helpers'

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

  const live = (more: Record<string, unknown> = {}) =>
    mount(PynSubIssues, {
      props: { items: subIssues, ...repo, canEdit: true, ...more },
      attachTo: document.body,
    })
  const press = async (w: ReturnType<typeof live>, label: string) => {
    const button = w.find<HTMLButtonElement>(`button[aria-label="${label}"]`)
    button.element.focus()
    await button.trigger('click')
  }
  const focused = () => document.activeElement?.getAttribute('aria-label')
  const [first, second, third] = subIssues

  it('gives the focus back to a moved row once the change is no longer busy', async () => {
    const w = live()
    await press(w, 'Move #33 up')
    await w.setProps({ busy: true })
    await w.setProps({ items: [second!, first!, third!] })
    ;(document.activeElement as HTMLElement).blur()
    await w.setProps({ busy: false })
    await flushPromises()
    expect(focused()).toBe('Move #33 down')
    w.unmount()
  })

  it('does not take the focus on a change after a failed move', async () => {
    const w = live()
    await press(w, 'Move #33 up')
    await w.setProps({ error: 'Could not move' })
    ;(document.activeElement as HTMLElement).blur()
    await w.setProps({ items: [second!, first!, third!] })
    await flushPromises()
    expect(document.activeElement).toBe(document.body)
    w.unmount()
  })

  it('moves the focus to the neighbouring remove button, or Add, after a removal', async () => {
    const w = live()
    await press(w, 'Remove sub-issue #33')
    await w.setProps({ items: [first!, third!] })
    await flushPromises()
    expect(focused()).toBe('Remove sub-issue acme/engine#7')
    await press(w, 'Remove sub-issue acme/engine#7')
    await w.setProps({ items: [first!] })
    await flushPromises()
    expect(focused()).toBe('Remove sub-issue #40')
    await press(w, 'Remove sub-issue #40')
    await w.setProps({ items: [] })
    await flushPromises()
    expect(document.activeElement).toBe(w.find('[data-add]').element)
    w.unmount()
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

  it('has a milestone section only with something to show or do', () => {
    const bare = { ...issue, milestone: undefined }
    const section = (more: Record<string, unknown> = {}) =>
      page({ issue: bare, ...more })
        .find('[data-section="milestone"]')
        .exists()
    expect(section()).toBe(false)
    expect(section({ canMilestone: true })).toBe(true)
    expect(section({ milestones: [] })).toBe(true)
    expect(page().find('[data-section="milestone"]').exists()).toBe(true)
  })

  it('can clear a milestone that is not offered', async () => {
    const others = milestones.filter((m) => m.number !== issue.milestone!.number)
    const w = page({ milestones: others, canMilestone: true })
    await w.find('button[aria-label="Edit milestone"]').trigger('click')
    await w.find('[data-section="milestone"] [role="menuitemradio"]').trigger('click')
    expect(w.emitted('setMilestone')).toEqual([[null]])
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
    await w.find('input[placeholder="YYYY-MM-DD"]').setValue('2026-10-01')
    await w.find('form').trigger('submit')
    expect(w.emitted('create')).toEqual([[{ title: 'Beta', description: '', dueOn: '2026-10-01' }]])
    await w.setProps({ counts: { open: 3, closed: 1 } })
    await flushPromises()
    expect(w.emitted('update:editing')).toEqual([[null]])
  })
})

describe('PynMilestoneList drafts', () => {
  it('keeps the draft of a failed update when only the counts change', async () => {
    const w = mount(PynMilestoneList, {
      props: {
        milestones,
        counts: { open: 2, closed: 1 },
        canEdit: true,
        editing: milestones[0]!.number,
        now,
      },
    })
    await w.find('input').setValue('Renamed')
    await w.find('form').trigger('submit')
    await w.setProps({
      saveError: 'Could not save',
      milestones: milestones.map((m) => ({ ...m, openCount: m.openCount + 1 })),
    })
    await flushPromises()
    expect(w.emitted('update:editing')).toBeUndefined()
    expect(w.find<HTMLInputElement>('input').element.value).toBe('Renamed')
  })
})

describe('PynIssueList milestones', () => {
  it('filters by milestone from the select and the row', async () => {
    const w = mount(PynIssueList, {
      props: { issues: issueList, count: 5, counts: { open: 3, closed: 2 }, milestones, now },
    })
    await chooseFilter(w, 'milestone', 'No Milestone')
    await chooseFilter(w, 'milestone', milestones.find((m) => m.number === 2)!.title)
    await chooseFilter(w, 'milestone', 'All Milestones')
    await w.find('button[aria-label="Filter by milestone Vertical slice"]').trigger('click')
    expect(w.emitted('selectMilestone')).toEqual([['none'], [2], [null], [3]])
  })
})

describe('organization milestones', () => {
  const both = [...milestones, orgMilestone]

  it('are set apart from the repository milestone of the same number', async () => {
    const w = mount(PynIssuePage, {
      props: {
        issue: { ...issue, milestone: orgMilestone },
        milestones: both,
        canMilestone: true,
        ...repo,
        now,
      },
      attachTo: document.body,
    })
    const section = w.find('[data-section="milestone"]')
    expect(section.find('[data-milestone-scope]').text()).toBe('Organization')
    const pick = async (name: string) => {
      await section.find('button').trigger('click')
      const items = section.findAll('[role^="menuitem"]')
      await items.find((i) => i.text().replace('✓', '').trim() === name)!.trigger('click')
    }
    await pick('Vertical slice')
    await pick('Launch across every repository (Organization)')
    await w.setProps({ issue })
    await pick('Launch across every repository (Organization)')
    expect(w.emitted('setMilestone')).toEqual([[3], [null], [3, 'organization']])
    w.unmount()
  })

  it('filter the list by scope and number, from a row and the select', async () => {
    const w = mount(PynIssueList, {
      props: {
        issues: [{ ...issueList[0]!, milestone: orgMilestone }],
        count: 1,
        counts: { open: 1, closed: 0 },
        milestones: both,
        now,
      },
    })
    const row = w.find('button[data-milestone]')
    expect(row.attributes('aria-label')).toBe(
      'Filter by milestone Launch across every repository Organization',
    )
    await row.trigger('click')
    await chooseFilter(w, 'milestone', 'Launch across every repository (Organization)')
    await chooseFilter(w, 'milestone', 'Vertical slice')
    expect(w.emitted('selectMilestone')).toEqual([[3, 'organization'], [3, 'organization'], [3]])
  })

  it('are picked for a new issue with their scope', async () => {
    const w = mount(PynIssueForm, { props: { milestones: both, title: 'T' } })
    const select = w.findAll('select')[1]!
    await select.setValue('organization:3')
    await w.find('form').trigger('submit')
    await select.setValue('3')
    await w.find('form').trigger('submit')
    expect(w.emitted('submit')).toEqual([
      [{ title: 'T', body: '', type: 'issue', milestone: 3, milestoneScope: 'organization' }],
      [{ title: 'T', body: '', type: 'issue', milestone: 3 }],
    ])
  })

  it('take their own empty text', () => {
    const w = mount(PynMilestoneList, {
      props: { milestones: [], counts: { open: 0, closed: 0 }, emptyDescription: 'Shared ones.' },
    })
    expect(w.text()).toContain('Shared ones.')
  })

  it('list their issues behind Open and Closed tabs with their own texts', async () => {
    const w = mount(PynMyWorkList, {
      props: {
        kind: 'issues',
        items: myIssues,
        total: 3,
        status: 'open',
        counts: { open: 3, closed: 0 },
        label: 'Milestone issues',
        emptyDescription: 'Nothing here.',
      },
    })
    expect(w.attributes('aria-label')).toBe('Milestone issues')
    await w.find('[data-status-tab="closed"]').trigger('click')
    expect(w.emitted('update:status')).toEqual([['closed']])
    await w.setProps({ status: 'closed', items: [], total: 0 })
    expect(w.text()).toContain('No closed issues')
    expect(w.text()).toContain('Nothing here.')
  })
})

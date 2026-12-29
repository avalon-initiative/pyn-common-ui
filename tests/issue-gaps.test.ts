import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { PynIssueForm, PynIssuePage, PynMilestoneHeader, PynMilestoneList } from '../src'
import { changeEvents, issue, issueTimeline, milestones } from '../src/stories/issue-data'
import { now } from '../src/stories/landing-data'

const base = { issue, timeline: issueTimeline, owner: 'acme', name: 'castle-quest', now }
const page = (more: Record<string, unknown> = {}) =>
  mount(PynIssuePage, { props: { ...base, ...more }, attachTo: document.body })
type Page = ReturnType<typeof page>
const comment = async (w: Page, text: string) => {
  await w.find('[data-new-comment] textarea').setValue(text)
  await w.find('[data-new-comment]').trigger('submit')
}

describe('team only', () => {
  it('marks a team-only comment before and as it is sent', async () => {
    const w = page({ canComment: true, canPostInternal: true, canClose: true })
    await w.find('[data-internal-toggle]').setValue(true)
    expect(w.find('[data-new-comment]').attributes('data-team')).toBeDefined()
    expect(w.find('[data-new-comment] [data-submit]').text()).toBe('Add team-only comment')
    await comment(w, 'secret')
    await w.find('[data-state-button]').trigger('click')
    expect(w.emitted('submitComment')).toEqual([['secret', true]])
    expect(w.emitted('close')).toEqual([[{ reason: 'completed', body: 'secret', internal: true }]])
    w.unmount()
  })

  it('offers no switch on a team-only issue, and says it is one', () => {
    const w = page({
      issue: { ...issue, visibility: 'internal' },
      canComment: true,
      canPostInternal: true,
    })
    expect(w.find('[data-internal-toggle]').exists()).toBe(false)
    expect(w.find('[data-team-notice]').exists()).toBe(true)
    w.unmount()
  })

  it('makes an issue team only at once, and visible only after a confirmation', async () => {
    const w = page({ canSetInternal: true })
    await w.find('[data-set-internal]').trigger('click')
    expect(w.emitted('setInternal')).toEqual([[true]])
    await w.setProps({ issue: { ...issue, visibility: 'internal' } })
    await w.find('[data-set-internal]').trigger('click')
    expect(w.emitted('setInternal')).toHaveLength(1)
    const confirm = [...document.querySelectorAll('[role="dialog"] button')].find(
      (b) => b.textContent?.trim() === 'Make visible',
    ) as HTMLButtonElement
    confirm.click()
    expect(w.emitted('setInternal')).toEqual([[true], [false]])
    w.unmount()
  })

  it('asks for a team-only issue with its milestone', async () => {
    const w = mount(PynIssueForm, { props: { canSetInternal: true, milestones, title: 'T' } })
    await w.find('form').trigger('submit')
    await w.find('[data-internal-toggle]').setValue(true)
    await w.findAll('select')[1]!.setValue('3')
    await w.find('form').trigger('submit')
    expect(w.emitted('submit')).toEqual([
      [{ title: 'T', body: '', type: 'issue' }],
      [{ title: 'T', body: '', type: 'issue', internal: true, milestone: 3 }],
    ])
  })
})

describe('a team-only draft', () => {
  const internal = { ...issue, visibility: 'internal' }

  it('stays team only when its issue turns public', async () => {
    const w = page({ issue: internal, canComment: true, canPostInternal: true })
    await w.find('[data-new-comment] textarea').setValue('secret')
    await w.setProps({ issue })
    await w.find('[data-new-comment]').trigger('submit')
    expect(w.emitted('submitComment')).toEqual([['secret', true]])
    await w.find('[data-internal-toggle]').setValue(false)
    await w.find('[data-new-comment]').trigger('submit')
    expect(w.emitted('submitComment')![1]).toEqual(['secret'])
    w.unmount()
  })

  it('keeps its flag when the right to post team only is lost', async () => {
    const w = page({ canComment: true, canPostInternal: true, canClose: true })
    await w.find('[data-internal-toggle]').setValue(true)
    await w.find('[data-new-comment] textarea').setValue('secret')
    await w.setProps({ canPostInternal: false })
    expect(w.find('[data-internal-toggle]').exists()).toBe(true)
    await w.find('[data-new-comment]').trigger('submit')
    await w.find('[data-state-button]').trigger('click')
    await w.setProps({ issue: { ...issue, state: 'closed' }, canReopen: true })
    await w.find('[data-state-button]').trigger('click')
    expect(w.emitted('submitComment')).toEqual([['secret', true]])
    expect(w.emitted('close')).toEqual([[{ reason: 'completed', body: 'secret', internal: true }]])
    expect(w.emitted('reopen')).toEqual([['secret', true]])
    w.unmount()
  })

  it('keeps the flag of a new issue when the right to set it is lost', async () => {
    const w = mount(PynIssueForm, { props: { canSetInternal: true, title: 'T' } })
    await w.find('[data-internal-toggle]').setValue(true)
    await w.setProps({ canSetInternal: false })
    expect(w.find('[data-internal-toggle]').exists()).toBe(true)
    await w.find('form').trigger('submit')
    expect(w.emitted('submit')![0]![0]).toMatchObject({ internal: true })
  })

  it('keeps a new issue team only when the visibility turns public', async () => {
    const w = mount(PynIssueForm, { props: { visibility: 'internal', title: 'T' } })
    await w.setProps({ visibility: 'public' })
    await w.find('form').trigger('submit')
    expect(w.emitted('submit')![0]![0]).toMatchObject({ internal: true })
  })

  it.each([
    ['repository', { name: 'other' }],
    ['right to change it', { canSetInternal: false }],
  ])('drops the visibility confirmation when the %s changes', async (_, change) => {
    const w = page({ issue: internal, canSetInternal: true })
    await w.find('[data-set-internal]').trigger('click')
    expect(document.querySelector('[role="dialog"]')).not.toBeNull()
    await w.setProps(change)
    await w.setProps({ canSetInternal: true })
    await flushPromises()
    expect(document.querySelector('[role="dialog"]')).toBeNull()
    w.unmount()
  })
})

describe('timeline', () => {
  it('words every change the server reports', () => {
    const w = page({ timeline: changeEvents })
    const lines = w.findAll('li[data-kind]').slice(1)
    expect(lines).toHaveLength(changeEvents.length)
    const text = lines.map((l) => l.text().replace(/\s+/g, ' ')).join('\n')
    for (const part of [
      'removed the blocked label',
      'unassigned J jamie',
      'removed their assignment',
      'changed the type from Task to Bug',
      'made this issue team only',
      'made this issue visible to everyone',
      'added this to the Vertical slice milestone',
      'removed this from the Art pass milestone',
      'deleted a comment',
      'edited the description',
      'closed this as duplicate',
    ])
      expect(text).toContain(part)
    w.unmount()
  })

  it('deletes a comment after a confirmation', async () => {
    const w = page({ deletableComments: ['c1'] })
    await w.find('[data-delete-comment]').trigger('click')
    expect(w.emitted('deleteComment')).toBeUndefined()
    const confirm = [...document.querySelectorAll('[role="dialog"] button')].find(
      (b) => b.textContent?.trim() === 'Delete comment',
    ) as HTMLButtonElement
    confirm.click()
    expect(w.emitted('deleteComment')).toEqual([['c1']])
    await w.setProps({ timeline: issueTimeline.filter((e) => e.id !== 'c1') })
    await flushPromises()
    expect(document.querySelector('[role="dialog"]')).toBeNull()
    w.unmount()
  })
})

describe('assignee picker', () => {
  const accounts = [{ user: 'jamie' }, { user: 'robin', display_name: 'Robin Vale' }]
  const open = async (w: Page) => w.find('button[aria-label="Edit assignees"]').trigger('click')
  const names = (w: Page) =>
    w.findAll('[data-section="assignees"] [role="menuitemcheckbox"]').map((i) => i.text())

  it('filters the supplied accounts by name or display name', async () => {
    const w = page({
      issue: { ...issue, assignees: [] },
      canAssign: true,
      assigneeCandidates: accounts,
    })
    await open(w)
    expect(names(w)).toHaveLength(2)
    await w.find('input[type="search"]').setValue('vale')
    expect(names(w)).toEqual(['robin · Robin Vale'])
    w.unmount()
  })

  it('asks the app to search after a pause in typing', async () => {
    vi.useFakeTimers()
    const w = page({ canAssign: true, assigneeSearchable: true, assigneeCandidates: [] })
    await open(w)
    await w.find('input[type="search"]').setValue(' rob ')
    vi.advanceTimersByTime(300)
    expect(w.emitted('searchAssignees')).toEqual([['rob']])
    vi.useRealTimers()
    w.unmount()
  })
})

describe('milestones', () => {
  it('reports unsaved changes in the list form, and none once it closes', async () => {
    const w = mount(PynMilestoneList, {
      props: { milestones, counts: { open: 2, closed: 1 }, canEdit: true, editing: 3 },
    })
    await w.find('textarea').setValue('New text')
    await flushPromises()
    await w.setProps({ editing: null })
    expect(w.emitted('dirty')).toEqual([[true], [false]])
  })

  it('edits and closes a milestone from its page', async () => {
    const w = mount(PynMilestoneHeader, {
      props: { milestone: milestones[0]!, canEdit: true, now },
    })
    expect(w.find('[data-numbers]').text()).toContain('62% complete')
    await w.find('[data-close]').trigger('click')
    await w.find('[data-edit]').trigger('click')
    await w.find('input').setValue('Renamed')
    await w.find('form').trigger('submit')
    expect(w.emitted('close')).toEqual([[3]])
    expect(w.emitted('update')![0]![0]).toMatchObject({ number: 3, title: 'Renamed' })
  })

  const header = () =>
    mount(PynMilestoneHeader, { props: { milestone: milestones[0]!, canEdit: true, now } })

  it("never carries one milestone's edit over to another", async () => {
    const w = header()
    await w.find('[data-edit]').trigger('click')
    await w.find('input').setValue('Renamed')
    await w.setProps({ milestone: milestones[1]! })
    expect(w.find('form').exists()).toBe(false)
    await w.find('[data-edit]').trigger('click')
    expect((w.find('input').element as HTMLInputElement).value).toBe(milestones[1]!.title)
  })

  it('keeps the text of a failed save through a refresh', async () => {
    const w = header()
    await w.find('[data-edit]').trigger('click')
    await w.find('input').setValue('Renamed')
    await w.find('form').trigger('submit')
    await w.setProps({ saveError: 'no' })
    await w.setProps({ milestone: { ...milestones[0]!, description: 'theirs' } })
    await w.setProps({ saveError: undefined })
    await w.setProps({ milestone: { ...milestones[0]!, description: 'theirs again' } })
    expect((w.find('input').element as HTMLInputElement).value).toBe('Renamed')
    await w.find('form').trigger('submit')
    await w.setProps({ milestone: { ...milestones[0]!, title: 'Renamed' } })
    expect(w.find('form').exists()).toBe(false)
  })
})

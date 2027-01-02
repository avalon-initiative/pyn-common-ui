import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { PynBoard } from '../src'
import PynSprintBar from '../src/components/PynSprintBar.vue'
import { board, sprintColumns, sprintNow, sprints } from '../src/stories/board-data'

const wrappers: { unmount: () => void }[] = []
afterEach(() => wrappers.splice(0).forEach((w) => w.unmount()))

const board$ = (props = {}) => {
  const w = mount(PynBoard, {
    attachTo: document.body,
    props: { board, columns: sprintColumns, org: 'acme', sprints, now: sprintNow, ...props },
  })
  wrappers.push(w)
  return w
}
const dialog = () => document.querySelector<HTMLElement>('[role="dialog"]')
const press = async (text: string, root: ParentNode = document) => {
  const found = [...root.querySelectorAll('button')].find((b) => b.textContent?.trim() === text)!
  found.click()
  await flushPromises()
}
const fill = async (input: HTMLInputElement | HTMLSelectElement, value: string) => {
  input.value = value
  input.dispatchEvent(new Event(input.tagName === 'SELECT' ? 'change' : 'input'))
  await flushPromises()
}
const menu = async (w: ReturnType<typeof board$>, text: string) => {
  const card = w.find('[data-column="none"] [data-card]')
  await card.find('button[aria-haspopup]').trigger('click')
  await flushPromises()
  await card
    .findAll('[role^="menuitem"]')
    .find((i) => i.text().includes(text))!
    .trigger('click')
}

describe('PynBoard sprints', () => {
  it('shows nothing about sprints without them', () => {
    const w = board$({ sprints: undefined, canManage: true })
    expect(w.text()).not.toContain('Sprint')
  })

  it('tells a board without a sprint what to do, by permission', () => {
    expect(board$({ sprints: [], canManage: true }).text()).toContain('Create Sprint')
    const reader = board$({ sprints: [] })
    expect(reader.text()).toContain('No sprint yet')
    expect(reader.find('[data-no-sprint] button').exists()).toBe(false)
  })

  it('asks for the sprint to show and sums it up, hidden issues as a number', async () => {
    const w = board$()
    await w.find('select').setValue('current')
    expect(w.emitted('update:sprint')![0]).toEqual(['current'])
    const summary = w.find('[data-sprint-summary]').text()
    expect(summary).toContain('9 issues')
    expect(summary).toContain('2 you cannot see')
    expect(summary).toContain('5 days left')
  })

  it('lists the running sprint once, marked current', async () => {
    const w = board$({ sprint: 2 })
    const select = w.find('select')
    const labels = () => select.findAll('option').map((o) => o.text())
    expect(labels().filter((l) => l.includes('Sprint 2'))).toEqual(['Sprint 2 (Current)'])
    expect(labels()).not.toContain('Current Sprint')
    expect(select.element.value).toBe('current')
    await select.setValue('3')
    await select.setValue('current')
    expect(w.emitted('update:sprint')!.at(-1)).toEqual(['current'])
    await w.setProps({ sprint: 'current', sprints: [sprints[2]] })
    expect(select.element.value).toBe('current')
    expect(labels()).toContain('Current Sprint')
  })

  it('hides the columns when the current sprint is asked for and none runs', () => {
    const w = board$({ sprint: 'current', sprints: [sprints[2]] })
    expect(w.text()).toContain('No sprint is running')
    expect(w.find('[data-column]').exists()).toBe(false)
  })

  it('will not start a sprint while another runs', () => {
    const w = board$({ sprint: 3, canManage: true })
    expect(w.find('[data-start]').attributes('disabled')).toBeDefined()
    expect(w.text()).toContain('Complete Sprint 2 before starting another sprint.')
  })

  it('creates a sprint, then shows it', async () => {
    const w = board$({ canManage: true })
    await w.find('[data-create-sprint]').trigger('click')
    await flushPromises()
    await press('Create Sprint', dialog()!)
    expect(w.emitted('createSprint')![0]).toEqual([
      { title: 'Sprint 4', startsOn: '2027-01-18', endsOn: '2027-01-31' },
    ])
    await w.setProps({ sprintBusy: 'create' })
    await w.setProps({
      sprintBusy: null,
      sprints: [...sprints, { ...sprints[2]!, number: 4, title: 'Sprint 4' }],
    })
    await flushPromises()
    expect(w.emitted('update:sprint')!.at(-1)).toEqual([4])
    expect(dialog()).toBeNull()
  })

  it('refuses an end date before the start and sends only what changed', async () => {
    const w = board$({ sprint: 3, canManage: true })
    await w.find('[data-edit-sprint]').trigger('click')
    await flushPromises()
    const [, , end] = dialog()!.querySelectorAll('input')
    await fill(end!, '2027-01-01')
    await press('Save', dialog()!)
    expect(w.emitted('editSprint')).toBeUndefined()
    await fill(end!, '2027-01-20')
    await press('Save', dialog()!)
    expect(w.emitted('editSprint')![0]).toEqual([{ number: 3, endsOn: '2027-01-20' }])
  })

  it('completes with a destination, keeping the dialog open on a refusal', async () => {
    const w = board$({ sprint: 'current', canManage: true })
    await w.find('[data-complete]').trigger('click')
    await flushPromises()
    expect(dialog()!.textContent).toContain('4 open issues')
    await fill(dialog()!.querySelector('select')!, '3')
    await press('Complete Sprint', dialog()!)
    expect(w.emitted('completeSprint')![0]).toEqual([{ number: 2, moveTo: 3 }])
    await w.setProps({ sprintBusy: 'complete' })
    await w.setProps({ sprintBusy: null, sprintCompleteError: 'No.' })
    expect(dialog()!.textContent).toContain('No.')
  })

  // An empty sprint still needs a destination; a completed one has none.
  it.each([
    { number: 3, moveTo: 'backlog' },
    { number: 1, moveTo: null },
  ])('deletes sprint $number with destination $moveTo', async ({ number, moveTo }) => {
    const w = board$({ sprint: number, canManage: true })
    await w.find('[data-delete-sprint]').trigger('click')
    await flushPromises()
    await press('Delete Sprint', dialog()!)
    expect(w.emitted('deleteSprint')![0]).toEqual([{ number, moveTo }])
    await w.setProps({ sprints: sprints.filter((s) => s.number !== number) })
    await flushPromises()
    expect(dialog()).toBeNull()
    expect(w.emitted('update:sprint')!.at(-1)).toEqual(['all'])
  })

  it('moves an issue between sprints and out from its card', async () => {
    const w = board$()
    await menu(w, 'Sprint 3')
    expect(w.emitted('addToSprint')![0]![0]).toMatchObject({ name: 'web', sprint: 3 })
    await w.setProps({ busy: true })
    await w.setProps({ busy: false })
    await flushPromises()
    expect(w.find('[data-announcement]').text()).toContain('to Sprint 3')
    await menu(w, 'Remove From Sprint')
    expect(w.emitted('removeFromSprint')![0]![0]).toMatchObject({ sprint: 2 })
  })

  it('adds an issue into the sprint in view', async () => {
    const w = board$({ sprint: 'current' })
    await w.find('[data-add-issue]').trigger('click')
    await flushPromises()
    await fill(dialog()!.querySelector('input')!, 'web#12')
    await press('Add', dialog()!)
    expect(w.emitted('add')![0]![0]).toMatchObject({ number: 12, sprint: 2 })
  })
})

const bar$ = (props = {}) => {
  const w = mount(PynSprintBar, {
    attachTo: document.body,
    props: { sprints, now: sprintNow, canManage: true, ...props },
  })
  wrappers.push(w)
  return w
}
const open$ = async (w: ReturnType<typeof bar$>, selector: string) => {
  const button = w.find<HTMLButtonElement>(selector).element
  button.focus()
  button.click()
  await flushPromises()
  return button
}
const refetched = () => sprints.map((s) => ({ ...s }))
const added = [...sprints, { ...sprints[2]!, number: 4, title: 'Sprint 4' }]

describe('PynSprintBar dialogs', () => {
  it('keeps typed edits over a refetch and closes once the edit shows', async () => {
    const w = bar$({ view: 3 })
    await open$(w, '[data-edit-sprint]')
    const name = dialog()!.querySelector('input')!
    await fill(name, 'Renamed')
    await w.setProps({ sprints: refetched() })
    expect(name.value).toBe('Renamed')
    await press('Save', dialog()!)
    await w.setProps({ busy: 'edit' })
    await w.setProps({
      busy: null,
      sprints: sprints.map((s) => (s.number === 3 ? { ...s, title: 'Renamed' } : s)),
    })
    await flushPromises()
    expect(dialog()).toBeNull()
  })

  it('keeps the chosen destination over a refetch, until that sprint is gone', async () => {
    const w = bar$({ view: 2 })
    await open$(w, '[data-complete]')
    const select = dialog()!.querySelector('select')!
    await fill(select, '3')
    await w.setProps({ sprints: refetched() })
    expect(select.value).toBe('3')
    await w.setProps({ sprints: sprints.filter((s) => s.number !== 3) })
    expect(select.value).toBe('backlog')
    await press('Complete Sprint', dialog()!)
    expect(w.emitted('complete')![0]).toEqual([{ number: 2, moveTo: 'backlog' }])
  })

  it.each([
    { opener: '[data-create-sprint]', prop: 'createError', submit: 'Create Sprint' },
    { opener: '[data-edit-sprint]', prop: 'editError', submit: 'Save' },
  ])('forgets $prop when the dialog is reopened', async ({ opener, prop, submit }) => {
    const w = bar$({ view: 3 })
    await open$(w, opener)
    if (prop === 'editError') await fill(dialog()!.querySelector('input')!, 'Renamed')
    await press(submit, dialog()!)
    await w.setProps({ [prop]: 'No.' })
    expect(dialog()!.textContent).toContain('No.')
    await press('Cancel', dialog()!)
    await open$(w, opener)
    expect(dialog()!.textContent).not.toContain('No.')
  })

  it.each(['refused', 'cancelled'])(
    'stays in view when a sprint appears after a %s create',
    async (how) => {
      const w = bar$()
      await open$(w, '[data-create-sprint]')
      await press('Create Sprint', dialog()!)
      await w.setProps({ busy: 'create' })
      if (how === 'refused') await w.setProps({ busy: null, createError: 'No.' })
      await press('Cancel', dialog()!)
      await w.setProps({ busy: null, sprints: added })
      expect(w.emitted('update:view')).toBeUndefined()
    },
  )

  it.each([
    { view: 3, opener: '[data-delete-sprint]' },
    { view: 2, opener: '[data-complete]' },
    { view: 1, opener: '[data-delete-sprint]' },
  ])('returns focus from $opener of sprint $view', async ({ view, opener }) => {
    const w = bar$({ view })
    const button = await open$(w, opener)
    await press('Cancel', dialog()!)
    expect(document.activeElement).toBe(button)
  })

  it('returns focus from the start dialog', async () => {
    const w = bar$({ view: 3, sprints: [sprints[2]] })
    const button = await open$(w, '[data-start]')
    await press('Cancel', dialog()!)
    expect(document.activeElement).toBe(button)
  })

  it('moves focus to the picker when viewing all issues', async () => {
    const w = bar$({ view: 'current', sprints: [sprints[2]] })
    await press('View All Issues', w.element)
    expect(document.activeElement).toBe(w.find('select').element)
  })
})

describe('sprint completion warning', () => {
  it('names the sprint on open and warns with the counts loaded for it', async () => {
    const w = board$({ canManage: true, sprint: 2 })
    await w.find('[data-complete]').trigger('click')
    await flushPromises()
    expect(w.emitted('completeSprintOpen')).toEqual([[2]])
    expect(dialog()!.querySelector('[data-warning]')).toBeNull()
    await w.setProps({
      sprintCompleteWarning: {
        sprint: 2,
        counts: [
          { status: 'Done', count: 2 },
          { status: 'Released', count: 1 },
          { status: 'Dropped', count: 0 },
        ],
      },
    })
    const shown = dialog()!.querySelector('[role="status"] [data-warning]')!
    expect([...shown.querySelectorAll('li')].map((li) => li.textContent?.trim())).toEqual([
      'Done: 2 open issues',
      'Released: 1 open issue',
    ])
    await w.setProps({ sprintCompleteWarning: { sprint: 2, text: 'Done still has open issues.' } })
    expect(dialog()!.textContent).toContain('Done still has open issues.')
  })

  it('leaves out a warning loaded for another sprint', async () => {
    const w = board$({ canManage: true, sprint: 2 })
    await w.find('[data-complete]').trigger('click')
    await flushPromises()
    await w.setProps({ sprintCompleteWarning: { sprint: 1, text: 'Open in Done.' } })
    expect(dialog()!.querySelector('[data-warning]')).toBeNull()
    await w.setProps({
      sprintCompleteWarning: { sprint: 1, counts: [{ status: 'Done', count: 2 }] },
    })
    expect(dialog()!.querySelector('[data-warning]')).toBeNull()
  })

  it('neither asks nor warns when deleting', async () => {
    const w = board$({
      canManage: true,
      sprint: 2,
      sprintCompleteWarning: { sprint: 2, text: 'Open in Done.' },
    })
    await w.find('[data-delete-sprint]').trigger('click')
    await flushPromises()
    expect(w.emitted('completeSprintOpen')).toBeUndefined()
    expect(dialog()!.querySelector('[data-warning]')).toBeNull()
  })
})

describe('read-only board', () => {
  it('offers no drag, card menu or adding, and cards still open', async () => {
    const w = board$({ readonly: true, openable: true, reorderable: true })
    const card = w.find('[data-card]')
    expect(card.attributes('draggable')).toBe('false')
    expect(card.find('button[aria-haspopup]').exists()).toBe(false)
    expect(w.find('[data-add-to]').exists()).toBe(false)
    expect(w.find('[data-add-issue]').exists()).toBe(false)
    // A drop ends the drag, so each column gets its own.
    for (const column of w.findAll('[data-column]')) {
      await card.find('span').trigger('dragstart')
      await column.trigger('drop', { clientY: 999 })
    }
    expect(w.emitted('move')).toBeUndefined()
    expect(w.emitted('reorder')).toBeUndefined()
    const title = card.find('a, button')
    await title.trigger('click')
    expect(w.emitted('open')).toHaveLength(1)
  })
})

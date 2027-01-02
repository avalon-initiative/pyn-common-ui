import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { PynBoard } from '../src'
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

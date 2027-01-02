import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { PynBoardTable } from '../src'
import { moveColumn, sortRows } from '../src/state/board-table.state'
import { dragTarget, slideBy } from '../src/state/column-drag.state'
import { tableFields, tableRows } from '../src/stories/board-table-data'
import type { BoardTableView } from '../src'

const wrappers: { unmount: () => void }[] = []
afterEach(() => {
  wrappers.splice(0).forEach((w) => w.unmount())
  document.body.innerHTML = ''
})

const view = (over: Partial<BoardTableView> = {}): BoardTableView => ({
  order: [],
  hidden: [],
  sort: null,
  group: null,
  ...over,
})
function table(props: Record<string, unknown> = {}) {
  const w = mount(PynBoardTable, {
    attachTo: document.body,
    props: { fields: tableFields, rows: tableRows, ...props },
  })
  wrappers.push(w)
  return w
}
type Table = ReturnType<typeof table>

const cell = (w: Table, id: string, field: string) =>
  w.find(`tr[data-row="${id}"] [data-field="${field}"]`)
const heads = (w: Table) => w.findAll('thead th[data-col]').map((th) => th.text())
async function choose(trigger: ReturnType<Table['find']>, label: string) {
  await trigger.trigger('click')
  await flushPromises()
  const item = [...document.querySelectorAll<HTMLElement>('[role^="menuitem"]')].find(
    (el) => el.textContent?.trim() === label,
  )!
  item.click()
  await flushPromises()
}

describe('board table state', () => {
  it('sorts choices by their listed order with empty values last both ways', () => {
    const ids = (direction: 'asc' | 'desc') =>
      sortRows(tableRows, tableFields, { key: 'status', direction }).map((r) => r.number)
    expect(ids('asc')).toEqual([14, 12, 21, 23])
    expect(ids('desc')).toEqual([21, 12, 14, 23])
  })

  it('moves a shown column without moving a hidden one', () => {
    const next = moveColumn(tableFields, view({ hidden: ['assignees'] }), 0, 1)
    expect(next.slice(0, 3)).toEqual(['status', 'assignees', 'repo'])
  })

  it('keeps a dragged column inside the row and slides its neighbours aside', () => {
    const spans = [0, 100, 200].map((left) => ({ left, right: left + 100 }))
    const drag = dragTarget(spans, 0, 500)
    expect(drag).toMatchObject({ to: 2, dx: 200 })
    expect([0, 1, 2].map((i) => slideBy(drag, i))).toEqual([200, -100, -100])
    expect(dragTarget(spans, 1, -20).to).toBe(1)
  })
})

describe('PynBoardTable', () => {
  it('reports a single choice, and several as the whole list', async () => {
    const w = table()
    await choose(cell(w, 'web#12', 'status').find('button'), 'Done')
    await choose(cell(w, 'web#12', 'labels').find('button'), 'ui')
    expect(w.emitted('edit')).toEqual([
      [{ id: 'web#12', field: 'status', value: '3' }],
      [{ id: 'web#12', field: 'labels', value: ['bug', 'ui'] }],
    ])
  })

  it('names a cell with its value and offers no control where editing is not allowed', () => {
    const w = table()
    expect(cell(w, 'web#12', 'status').find('button').attributes('aria-label')).toBe(
      'Status of #12: In Progress',
    )
    expect(w.find('tr[data-row="web#23"]').findAll('input, [data-field] button')).toEqual([])
    expect(cell(w, 'web#12', 'repo').find('button').exists()).toBe(false)
  })

  it('commits typed numbers once and refuses what is not a number', async () => {
    const w = table()
    const input = cell(w, 'web#12', 'estimate').find('input')
    await input.setValue('eight')
    await input.trigger('keydown.enter')
    expect(cell(w, 'web#12', 'estimate').find('[role="alert"]').exists()).toBe(true)
    await input.setValue('8')
    await input.trigger('keydown.enter')
    await input.trigger('blur')
    expect(w.emitted('edit')).toEqual([[{ id: 'web#12', field: 'estimate', value: 8 }]])
  })

  it('renames a title, and Escape leaves it as it was', async () => {
    const w = table()
    const row = () => w.find('tr[data-row="web#12"] th')
    const pencil = () => row().find('[aria-label="Edit title of #12"]')
    await pencil().trigger('click')
    await row().find('input').setValue('Something else')
    await row().find('input').trigger('keydown.esc')
    expect(w.emitted('rename')).toBeUndefined()
    await pencil().trigger('click')
    await row().find('input').setValue('Limit sign-ins')
    await row().find('input').trigger('keydown.enter')
    expect(w.emitted('rename')).toEqual([[{ id: 'web#12', title: 'Limit sign-ins' }]])
  })

  it('shows what is pending and what was refused on the cell', () => {
    const rows = [{ ...tableRows[0]!, pending: ['status'], errors: { labels: 'Not allowed.' } }]
    const w = table({ rows })
    expect(cell(w, 'web#12', 'status').attributes('aria-busy')).toBe('true')
    expect(cell(w, 'web#12', 'labels').find('[role="alert"]').text()).toBe('Not allowed.')
  })

  it('moves and hides columns from their menu, and shows them again', async () => {
    const w = table({
      'onUpdate:view': (next: BoardTableView) => w.setProps({ view: next }),
      view: view(),
    })
    const menu = (name: string) => w.find(`[aria-label="${name} column menu"]`)
    await choose(menu('Status'), 'Move Left')
    expect(heads(w).slice(0, 3)).toEqual(['Repository', 'Status', 'Assignees'])
    expect(document.activeElement).toBe(menu('Status').element)
    await choose(menu('Status'), 'Hide Field')
    expect(heads(w)).not.toContain('Status')
    await choose(w.find('[aria-label="Show or hide fields"]'), 'Status')
    expect(heads(w)[1]).toBe('Status')
  })

  it('groups rows under headings with counts', () => {
    const w = table({ view: view({ group: 'sprint' }) })
    expect(w.findAll('th[scope="rowgroup"]').map((h) => h.text())).toEqual([
      'Sprint 1 2 items',
      'Sprint 2 1 item',
      'No Sprint 1 item',
    ])
  })

  it('opens the side panel from a title; Escape in a cell menu keeps it open', async () => {
    const w = table({
      'onUpdate:openId': (openId: string | null) => w.setProps({ openId }),
    })
    await w.find('tr[data-row="web#12"] [data-test="open"]').trigger('click')
    await flushPromises()
    const panel = () => document.querySelector<HTMLElement>('[role="dialog"]')
    expect(panel()?.textContent).toContain('web #12')
    panel()!.querySelector<HTMLElement>('[data-field="status"] button')!.click()
    await flushPromises()
    const escape = () =>
      document.activeElement!.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
      )
    escape()
    await flushPromises()
    expect(panel()?.querySelector('[role="menu"]')).toBeNull()
    expect(w.emitted('update:openId')).toEqual([['web#12']])
    escape()
    expect(w.emitted('update:openId')).toEqual([['web#12'], [null]])
  })

  it('adds an item from the row at the bottom and leaves the text to the app', async () => {
    const w = table({ canAdd: true })
    const input = w.find('form input')
    await input.setValue('  Webhook retries  ')
    await w.find('form').trigger('submit')
    expect(w.emitted('add')).toEqual([['Webhook retries']])
    expect((input.element as HTMLInputElement).value).toBe('  Webhook retries  ')
  })
})

import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { PynBoardTable } from '../src'
import { moveColumn, sortRows } from '../src/state/board-table.state'
import { dragTarget, slideBy } from '../src/state/drag.state'
import { tableFields, tableRows } from '../src/stories/board-table-data'
import type { BoardTableRow, BoardTableView } from '../src'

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
    (el) => el.textContent?.replace('✓', '').trim() === label,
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

const later = async () => {
  await new Promise((done) => setTimeout(done))
  await flushPromises()
}
const panel = () => document.querySelector<HTMLElement>('[data-test="panel"]')!
const items = () => [...document.querySelectorAll<HTMLElement>('[role^="menuitem"]')]
const named = (label: string) =>
  items().find((el) => el.textContent?.replace('✓', '').trim() === label)!
const key = (name: string) =>
  document.activeElement!.dispatchEvent(
    new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }),
  )
const order = (w: Table) => w.findAll('tr[data-row]').map((tr) => tr.attributes('data-row'))
const changed = (id: string, values: BoardTableRow['values']) =>
  tableRows.map((r) => (r.id === id ? { ...r, values: { ...r.values, ...values } } : r))

// Browsers blur a focused control as it is removed; jsdom does not.
function blurOnRemoval(input: HTMLInputElement) {
  const holder = input.closest('[data-test="panel"]')!
  const remove = holder.parentNode!.removeChild.bind(holder.parentNode)
  holder.parentNode!.removeChild = <T extends Node>(node: T) => {
    if ((node as Node) === holder) input.dispatchEvent(new FocusEvent('blur'))
    return remove(node) as T
  }
}

describe('PynBoardTable while it changes', () => {
  it('sends text left in the panel to the row it was typed on', async () => {
    const w = table({ openId: 'web#12' })
    await flushPromises()
    const input = panel().querySelector<HTMLInputElement>('[data-field="notes"] input')!
    input.value = 'For twelve'
    input.dispatchEvent(new Event('input'))
    blurOnRemoval(input)
    await w.setProps({ openId: 'web#14' })
    expect(w.emitted('edit')).toEqual([[{ id: 'web#12', field: 'notes', value: 'For twelve' }]])
  })

  it('does not put back a title that changed while the editor was untouched', async () => {
    const w = table()
    const th = () => w.find('tr[data-row="web#12"] th')
    await th().find('[aria-label="Edit title of #12"]').trigger('click')
    await w.setProps({ rows: [{ ...tableRows[0]!, title: 'Renamed elsewhere' }] })
    await th().find('input').trigger('blur')
    expect(w.emitted('rename')).toBeUndefined()
  })

  it('keeps rows in place while one has focus, then sorts them', async () => {
    const w = table({ view: view({ sort: { key: 'estimate', direction: 'asc' } }) })
    const before = order(w)
    const input = cell(w, 'web#14', 'notes').find('input').element as HTMLInputElement
    input.focus()
    await w.find('tr[data-row="web#14"]').trigger('focusin')
    await w.setProps({ rows: changed('web#14', { estimate: 9 }) })
    expect(order(w)).toEqual(before)
    expect(document.activeElement).toBe(input)
    input.blur()
    await later()
    expect(order(w)).not.toEqual(before)
  })

  it('keeps a focused row in its group, even after it leaves the rows', async () => {
    const w = table({ view: view({ group: 'status' }) })
    const before = order(w)
    const input = cell(w, 'web#12', 'notes').find('input').element as HTMLInputElement
    input.focus()
    await input.dispatchEvent(new FocusEvent('focusin', { bubbles: true }))
    await w.setProps({ rows: changed('web#12', { status: '3' }) })
    expect(order(w)).toEqual(before)
    await w.setProps({ rows: tableRows.slice(1) })
    expect(order(w)).toEqual(before)
    expect(document.activeElement).toBe(input)
  })

  it('keeps the panel on a row that has left the rows', async () => {
    const w = table({ openId: 'web#12' })
    await flushPromises()
    await w.setProps({ rows: tableRows.slice(1) })
    expect(panel().textContent).toContain('Rate limit sign-in attempts')
  })

  it('scrolls on touch and follows only the pointer that started a drag', () => {
    const w = table()
    const head = w.find('th[data-col="0"]').element as HTMLElement
    const at = (type: string, x: number, pointerId: number, pointerType = 'mouse') =>
      new PointerEvent(type, { bubbles: true, clientX: x, button: 0, pointerId, pointerType })
    head.dispatchEvent(at('pointerdown', 0, 1, 'touch'))
    window.dispatchEvent(at('pointermove', 50, 1, 'touch'))
    window.dispatchEvent(at('pointerup', 50, 1, 'touch'))
    head.dispatchEvent(at('pointerdown', 0, 2))
    window.dispatchEvent(at('pointermove', 50, 3))
    window.dispatchEvent(at('pointerup', 50, 3))
    expect(head.getAttribute('style')).toBeNull()
    window.dispatchEvent(at('pointermove', 50, 2))
    window.dispatchEvent(at('pointerup', 50, 2))
    expect(w.emitted('update:view')).toBeUndefined()
  })

  it('keeps a chosen value named and removable when results do not list it', async () => {
    const fields = tableFields.map((f) => (f.key === 'labels' ? { ...f, searchable: true } : f))
    const w = table({ fields })
    const results = fields.map((f) =>
      f.key === 'labels' ? { ...f, options: [{ value: 'ui', label: 'ui' }] } : f,
    )
    await w.setProps({ fields: results })
    expect(cell(w, 'web#12', 'labels').text()).toContain('bug')
    await choose(cell(w, 'web#12', 'labels').find('button'), 'bug')
    expect(w.emitted('edit')).toEqual([[{ id: 'web#12', field: 'labels', value: [] }]])
  })

  it('builds a second pick on the first, and takes none while one is saving', async () => {
    const w = table()
    await choose(cell(w, 'web#12', 'labels').find('button'), 'ui')
    named('docs').click()
    await flushPromises()
    expect(w.emitted('edit')![1]).toEqual([
      { id: 'web#12', field: 'labels', value: ['bug', 'ui', 'docs'] },
    ])
    await w.setProps({ rows: [{ ...tableRows[0]!, pending: ['labels'] }] })
    expect(named('ui').getAttribute('aria-disabled')).toBe('true')
    named('ui').click()
    expect(w.emitted('edit')).toHaveLength(2)
  })

  it('keeps Escape in a loading cell from closing the panel, then focuses the search', async () => {
    const bare = tableFields.map((f) => (f.key === 'labels' ? { ...f, options: undefined } : f))
    const w = table({ fields: bare, openId: 'web#12' })
    await flushPromises()
    const trigger = () => panel().querySelector<HTMLElement>('[data-field="labels"] button')!
    trigger().click()
    await flushPromises()
    expect(document.activeElement).toBe(trigger())
    key('Escape')
    await flushPromises()
    expect(items()).toEqual([])
    expect(w.emitted('update:openId')).toBeUndefined()
    trigger().click()
    await flushPromises()
    const options = Array.from({ length: 9 }, (_, i) => ({ value: `${i}`, label: `label ${i}` }))
    await w.setProps({
      fields: bare.map((f) => (f.key === 'labels' ? { ...f, options } : f)),
    })
    await flushPromises()
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Search Labels')
  })

  it('keeps typed text over an outside change and drops a stale error', async () => {
    const w = table()
    const input = () => cell(w, 'web#12', 'estimate').find('input')
    await input().setValue('eight')
    await input().trigger('keydown.enter')
    await w.setProps({ rows: changed('web#12', { estimate: 5 }) })
    expect((input().element as HTMLInputElement).value).toBe('eight')
    await input().setValue('8')
    await input().trigger('keydown.enter')
    await w.setProps({ rows: changed('web#12', { estimate: 8 }) })
    expect((input().element as HTMLInputElement).value).toBe('8')
    await w.setProps({ rows: changed('web#12', { estimate: 2 }) })
    expect((input().element as HTMLInputElement).value).toBe('2')
    expect(cell(w, 'web#12', 'estimate').find('[role="alert"]').exists()).toBe(false)
  })
})

it("heads a group with the app's count over all pages", () => {
  const grouped = view({ group: 'status' })
  const value = String(tableRows[0]!.values.status)
  const w = table({ view: grouped, groupCounts: { [value]: 118 } })
  expect(w.findAll('th[scope="rowgroup"]').map((h) => h.text())).toContainEqual(
    expect.stringContaining('118 items'),
  )
})

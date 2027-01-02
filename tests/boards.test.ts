import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { PynBoard, PynBoardList, PynBoardStatuses, PynTeamBoards, parseBoardIssue } from '../src'
import { board, boardSettings, boards, columns } from '../src/stories/board-data'

const wrappers: { unmount: () => void }[] = []
const keep = <T extends { unmount: () => void }>(w: T) => (wrappers.push(w), w)
afterEach(() => wrappers.splice(0).forEach((w) => w.unmount()))

const button = (root: ParentNode, text: string) =>
  [...root.querySelectorAll('button')].find((b) => b.textContent?.trim() === text)!
const board$ = (props = {}) =>
  keep(
    mount(PynBoard, { attachTo: document.body, props: { board, columns, org: 'acme', ...props } }),
  )

describe('parseBoardIssue', () => {
  it('takes only issues of the organization', () => {
    expect(parseBoardIssue('web#12', 'acme')).toEqual({ owner: 'acme', name: 'web', number: 12 })
    expect(parseBoardIssue('Acme/web#12', 'acme')?.number).toBe(12)
    expect(parseBoardIssue('other/web#12', 'acme')).toBeNull()
    expect(parseBoardIssue('#12', 'acme')).toBeNull()
  })
})

describe('PynBoard', () => {
  it('shows No status first, then the statuses in order with their counts', () => {
    const names = board$()
      .findAll('h2')
      .map((h) => h.text())
    expect(names[0]).toContain('No status')
    expect(names[1]).toMatch(/To Do\s*31/)
    expect(names.slice(2).map((n) => n.replace(/\d.*/, '').trim())).toEqual(['In Progress', 'Done'])
  })

  it('moves a card from its menu and announces it once it arrives', async () => {
    const w = board$()
    const card = w.find('[data-column="none"] [data-card]')
    await card.find('button[aria-haspopup]').trigger('click')
    await flushPromises()
    await card
      .findAll('[role="menuitemradio"]')
      .find((i) => i.text().includes('Done'))!
      .trigger('click')
    expect(w.emitted('move')![0]![0]).toMatchObject({ name: 'web', from: null, status: 3 })

    const moved = { ...columns[0]!.items[0]!, status: 3 }
    await w.setProps({
      columns: [columns[1]!, { status: 3, items: [moved], count: 1 }],
    })
    await flushPromises()
    expect(w.find('[data-announcement]').text()).toContain('to Done')
    expect(document.activeElement?.closest('[data-column="3"]')).not.toBeNull()
  })

  it('moves a card by drag and drop, and not onto its own column', async () => {
    const w = board$()
    const card = w.find('[data-column="none"] [data-card]')
    await card.trigger('dragstart')
    await w.find('[data-column="none"]').trigger('drop')
    expect(w.emitted('move')).toBeUndefined()
    await card.trigger('dragstart')
    await w.find('[data-column="2"]').trigger('drop')
    expect(w.emitted('move')![0]![0]).toMatchObject({ status: 2 })
  })

  const pick = async (w: ReturnType<typeof board$>, role: string, text: string) => {
    const card = w.find('[data-column="none"] [data-card]')
    await card.find('button[aria-haspopup]').trigger('click')
    await flushPromises()
    await card
      .findAll(`[role="${role}"]`)
      .find((i) => i.text().includes(text))!
      .trigger('click')
    // A browser drops the focus of a button that gets disabled.
    await w.setProps({ busy: true })
    ;(document.activeElement as HTMLElement).blur()
  }

  it('announces a finished move whose card is not in the loaded page', async () => {
    const w = board$()
    await pick(w, 'menuitemradio', 'To Do')
    const rest = { status: null, items: [], count: 0 }
    await w.setProps({ busy: false, columns: [rest, ...columns.slice(1)] })
    await flushPromises()
    expect(w.find('[data-announcement]').text()).toContain('to To Do')
    expect(document.activeElement).toBe(w.find('[data-column="1"] [data-add-to]').element)
  })

  it.each([
    ['move', 'menuitemradio', 'Done', { moveError: 'Refused.' }],
    ['removal', 'menuitem', 'Remove', { removeError: 'Refused.' }],
  ])('returns the focus to the menu after a refused %s', async (_, role, text, refusal) => {
    const w = board$()
    await pick(w, role, text)
    await w.setProps(refusal)
    await w.setProps({ busy: false })
    await flushPromises()
    const menu = w.find('[data-column="none"] [data-card] button[aria-haspopup]')
    expect(document.activeElement).toBe(menu.element)
  })

  it('drops no card that left the board while it was dragged', async () => {
    const w = board$()
    await w.find('[data-column="none"] [data-card]').trigger('dragstart')
    await w.setProps({ columns: columns.slice(1) })
    await w.find('[data-column="2"]').trigger('drop')
    expect(w.emitted('move')).toBeUndefined()
  })

  const three = () => {
    const first = columns[1]!.items[0]!
    const items = [
      first,
      ...[101, 102].map((number) => ({ ...first, issue: { ...first.issue, number } })),
    ]
    return { columns: [{ status: 1, items, count: 3 }], reorderable: true }
  }
  const numbers = () => three().columns[0]!.items.map((c) => c.issue.number)

  it('reorders a card from its menu and announces its place once it arrives', async () => {
    const props = three()
    const w = board$(props)
    const [a, b, c] = props.columns[0]!.items
    const card = w.find(`[data-column="1"] [data-card$="#${c!.issue.number}"]`)
    await card.find('button[aria-haspopup]').trigger('click')
    await flushPromises()
    expect(card.text()).not.toContain('Move Down')
    await card
      .findAll('[role="menuitem"]')
      .find((i) => i.text().includes('Move Up'))!
      .trigger('click')
    expect(w.emitted('reorder')![0]![0]).toMatchObject({
      number: numbers()[2],
      status: 1,
      after: { number: numbers()[0] },
    })
    await w.setProps({ columns: [{ status: 1, items: [a!, c!, b!], count: 3 }] })
    await flushPromises()
    expect(w.find('[data-announcement]').text()).toContain('position 2 of 3')
    expect(document.activeElement?.closest('[data-card]')).toBe(card.element)
  })

  it('reorders by drag to where the card is dropped, and not onto its own place', async () => {
    const w = board$(three())
    const cards = () => w.findAll('[data-column="1"] [data-card]')
    cards().forEach((c, i) => {
      c.element.getBoundingClientRect = () => ({ top: i * 100, height: 100 }) as DOMRect
    })
    const dropAt = async (card: number, clientY: number, column = '1') => {
      await cards()[card]!.trigger('dragstart')
      await w.find(`[data-column="${column}"]`).trigger('drop', { clientY })
    }
    await dropAt(2, 240)
    await dropAt(2, 160)
    expect(w.emitted('reorder')).toBeUndefined()
    await dropAt(2, 10)
    await dropAt(0, 500)
    expect(w.emitted('reorder')!.map((e) => (e[0] as { after: unknown }).after)).toMatchObject([
      null,
      { number: numbers()[2] },
    ])
    await dropAt(0, 0, '2')
    expect(w.emitted('move')![0]![0]).toMatchObject({ status: 2, after: null })
  })

  it('opens a card from its title, leaving modified clicks to the link', async () => {
    const w = board$({ openable: true })
    const title = w.find('[data-column="none"] [data-card] a')
    await title.trigger('click', { ctrlKey: true })
    expect(w.emitted('open')).toBeUndefined()
    await title.trigger('click')
    expect(w.emitted('open')![0]![0]).toMatchObject({ owner: 'acme', name: 'web' })
  })

  it('can leave out its header and the No status column', () => {
    const w = board$({ hideHeader: true, hideNoStatus: true, canManage: true })
    expect(w.find('h1').exists()).toBe(false)
    expect(w.find('[data-manage]').exists()).toBe(false)
    expect(w.find('[data-column="none"]').exists()).toBe(false)
    expect(w.find('[data-column="1"]').exists()).toBe(true)
  })

  it('asks for the next page of a column', async () => {
    const w = board$()
    await w.find('[data-column="1"] [data-load-more] button').trigger('click')
    expect(w.emitted('loadMore')).toEqual([[1]])
  })

  it('adds an issue to the column it was asked from', async () => {
    const w = board$()
    await w.find('[data-column="2"] [data-add-to]').trigger('click')
    const dialog = w.find('[role="dialog"]')
    await dialog.find('input').setValue('web#7')
    await dialog.find('form').trigger('submit')
    expect(w.emitted('add')![0]![0]).toEqual({ owner: 'acme', name: 'web', number: 7, status: 2 })
    await w.setProps({ busy: true })
    await w.setProps({ busy: false, addError: 'You may not add issues.' })
    expect(w.find('[role="dialog"]').text()).toContain('You may not add issues.')
    await w.setProps({ busy: true, addError: undefined })
    await w.setProps({ busy: false })
    expect(w.find('[role="dialog"]').exists()).toBe(false)
  })

  it('tells a new board what to do next', () => {
    const empty = { board: { ...board, statuses: [] }, columns: [] }
    expect(board$(empty).text()).toContain('Ask someone who manages this board')
    const managed = board$({ ...empty, canManage: true })
    expect(button(managed.element, 'Add Statuses')).toBeTruthy()
    expect(button(managed.element, 'Manage Statuses')).toBeTruthy()
  })
})

describe('PynBoardStatuses', () => {
  const statuses$ = () =>
    keep(
      mount(PynBoardStatuses, {
        attachTo: document.body,
        props: { open: true, statuses: board.statuses },
      }),
    )

  it('reorders with every id once', async () => {
    const w = statuses$()
    await w.find('button[aria-label="Move Done up"]').trigger('click')
    expect(w.emitted('reorder')).toEqual([[[1, 3, 2]]])
  })

  it('deletes only after a destination is chosen', async () => {
    const w = statuses$()
    await w.find('button[aria-label="Delete To Do"]').trigger('click')
    const confirm = () => button(w.element.parentElement!, 'Delete Status')
    expect(confirm().disabled).toBe(true)
    await w.findAll('select').at(-1)!.setValue('none')
    confirm().click()
    expect(w.emitted('delete')).toEqual([[{ id: 1, moveTo: null }]])
  })
})

describe('PynBoard management', () => {
  const dialog = (w: ReturnType<typeof board$>) => w.element.parentElement!

  it('sends only what was edited and closes once it is saved', async () => {
    const w = board$({ canManage: true, editing: true })
    await w.find('[role="dialog"] input').setValue('Next release')
    await w.find('[role="dialog"] form').trigger('submit')
    expect(w.emitted('editBoard')).toEqual([[{ title: 'Next release' }]])
    await w.setProps({ busy: true })
    await w.setProps({ busy: false, editError: 'Refused.' })
    expect(dialog(w).textContent).toContain('Refused.')
    await w.setProps({ editError: undefined, board: { ...board, title: 'Next release' } })
    expect(w.emitted('update:editing')).toEqual([[false]])
  })

  it('deletes only after a confirmation', async () => {
    const w = board$({ canManage: true, editing: true })
    button(dialog(w), 'Delete Board').click()
    await flushPromises()
    expect(w.emitted('deleteBoard')).toBeUndefined()
    const confirm = [...dialog(w).querySelectorAll('[role="dialog"]')].at(-1)!
    button(confirm, 'Delete Board').click()
    expect(w.emitted('deleteBoard')).toHaveLength(1)
  })

  it('stays open when a delete is refused after a refused save', async () => {
    const w = board$({ canManage: true, editing: true })
    await w.find('[role="dialog"] input').setValue('Next release')
    await w.find('[role="dialog"] form').trigger('submit')
    await w.setProps({ busy: true })
    await w.setProps({ busy: false, editError: 'Refused.' })
    button(dialog(w), 'Delete Board').click()
    await flushPromises()
    button([...dialog(w).querySelectorAll('[role="dialog"]')].at(-1)!, 'Delete Board').click()
    await w.setProps({ editError: undefined, busy: true })
    await w.setProps({ busy: false, deleteError: 'No.' })
    expect(w.emitted('update:editing')).toBeUndefined()
  })

  it('marks closing columns and changes what a status closes', async () => {
    const w = board$({ canManage: true, managing: true })
    expect(w.find('[data-column="3"] [data-closes]').text()).toBe('Closes as Completed')
    expect(w.find('[data-column="1"] [data-closes]').exists()).toBe(false)
    const select = w.find<HTMLSelectElement>('[data-status="1"] select')
    await select.setValue('not_planned')
    expect(w.emitted('setStatusCloses')).toEqual([[{ id: 1, closesAs: 'not_planned' }]])
    await w.setProps({ busy: true })
    await w.setProps({ busy: false, statusCloseError: 'Refused.' })
    expect(select.element.value).toBe('')
  })

  it('offers settings only to who may change them, and reverts a refused change', async () => {
    expect(board$({ canManage: true }).find('[data-settings]').exists()).toBe(false)
    const w = board$({ canManageSettings: true, configuring: true, settings: boardSettings })
    const box = w.find<HTMLInputElement>('[data-setting="moveChangesState"] input')
    await box.setValue(false)
    expect(w.emitted('updateSettings')).toEqual([[{ moveChangesState: false }]])
    await w.setProps({ busy: true })
    await w.setProps({ busy: false, settingsError: 'Refused.' })
    expect(box.element.checked).toBe(true)
  })
})

describe('PynBoardList', () => {
  it('creates a board for the organization or a team', async () => {
    const w = keep(
      mount(PynBoardList, {
        attachTo: document.body,
        props: { boards, canCreate: true, creating: true, teams: [{ slug: 'web', name: 'Web' }] },
      }),
    )
    await w.find('input').setValue('Sprint')
    await w.find('select').setValue('web')
    await w.find('form').trigger('submit')
    expect(w.emitted('create')).toEqual([[{ title: 'Sprint', description: '', team: 'web' }]])
  })
})

describe('PynTeamBoards', () => {
  it('links each board and shows only a running sprint', () => {
    const w = mount(PynTeamBoards, {
      props: {
        boards: [
          { ...boards[0]!, href: '/b/1', runningSprint: { number: 2, title: 'Sprint two' } },
          { ...boards[0]!, number: 9, href: '/b/9', runningSprint: null },
        ],
      },
    })
    const rows = w.findAll('[data-board]')
    expect(rows.map((r) => r.find('a').attributes('href'))).toEqual(['/b/1', '/b/9'])
    expect(rows[0]!.text()).toContain('Running sprint: Sprint two')
    expect(rows[1]!.text()).not.toContain('Running sprint')
  })

  it('says when the team has no boards, and why a list did not load', async () => {
    const w = mount(PynTeamBoards, { props: { boards: [] } })
    expect(w.find('h2').text()).toBe('Boards')
    expect(w.text()).toContain('This team has no boards')
    await w.setProps({ error: 'Could not load boards.' })
    expect(w.find('[role="alert"]').text()).toBe('Could not load boards.')
    expect(w.text()).not.toContain('This team has no boards')
  })
})

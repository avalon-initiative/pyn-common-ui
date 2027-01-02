import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { PynBoardViewMenu, PynBoardViewTabs } from '../src'
import { dragTarget, slideBy } from '../src/state/drag.state'
import { boardViews, viewFields, viewSettings } from '../src/stories/board-views-data'

let wrapper: VueWrapper
afterEach(() => {
  wrapper?.unmount()
  document.body.innerHTML = ''
})

const tabs = (props = {}) =>
  (wrapper = mount(PynBoardViewTabs, {
    props: { views: boardViews, active: 'sprint', canManage: true, ...props },
    attachTo: document.body,
  }))
const tab = (i: number) => wrapper.findAll('[role="tab"]')[i]!
const options = () => wrapper.find('[aria-haspopup="menu"]')
async function pick(label: string) {
  await options().trigger('click')
  await flushPromises()
  const item = wrapper.findAll('[role="menuitem"]').find((i) => i.text() === label)!
  await item.trigger('click')
  await flushPromises()
}

describe('PynBoardViewTabs', () => {
  it('marks the active tab, keeps one tab stop and selects on click', async () => {
    tabs({ dirty: true, panelId: 'view' })
    expect(tab(1).attributes('aria-selected')).toBe('true')
    expect(tab(1).attributes('aria-controls')).toBe('view')
    expect(tab(1).text()).toContain('(unsaved changes)')
    expect(tab(0).text()).not.toContain('unsaved')
    expect(wrapper.findAll('[role="tab"][tabindex="0"]')).toHaveLength(1)
    await tab(1).trigger('keydown', { key: 'ArrowRight' })
    expect(document.activeElement).toBe(tab(2).element)
    await tab(2).trigger('click')
    expect(wrapper.emitted('update:active')).toEqual([['roadmap']])
  })

  it('has only tabs inside the tablist', () => {
    tabs()
    const list = wrapper.find('[role="tablist"]').element
    expect([...list.children].every((c) => c.getAttribute('role') === 'tab')).toBe(true)
  })

  it('moves, duplicates and deletes from the menu', async () => {
    tabs()
    await pick('Move Left')
    expect(wrapper.emitted('reorder')).toEqual([[['sprint', 'backlog', 'roadmap', 'mine']]])
    expect(wrapper.find('[role="status"]').text()).toBe('Moved Current sprint to position 1 of 4.')
    expect(document.activeElement).toBe(options().element)
    await pick('Duplicate View')
    await pick('Delete View')
    expect(wrapper.emitted('duplicate')).toEqual([['sprint']])
    expect(wrapper.emitted('delete')).toEqual([['sprint']])
  })

  it('offers no move past an end and no delete of the last view', async () => {
    tabs({ views: [boardViews[0]], active: 'backlog' })
    await options().trigger('click')
    expect(wrapper.findAll('[role="menuitem"]').map((i) => i.text())).toEqual([
      'Rename View',
      'Duplicate View',
    ])
  })

  it('renames inline with Enter, cancels with Escape and returns focus to the tab', async () => {
    tabs()
    await pick('Rename View')
    const input = () => wrapper.find('input')
    expect(document.activeElement).toBe(input().element)
    await input().setValue('  Sprint 4 ')
    await input().trigger('keydown', { key: 'Enter' })
    await flushPromises()
    expect(wrapper.emitted('rename')).toEqual([[{ id: 'sprint', name: 'Sprint 4' }]])
    expect(document.activeElement).toBe(tab(1).element)
    await pick('Rename View')
    await input().setValue('Other')
    await input().trigger('keydown', { key: 'Escape' })
    await flushPromises()
    expect(input().exists()).toBe(false)
    expect(wrapper.emitted('rename')).toHaveLength(1)
  })

  it('keeps an outside rename when an untouched field blurs', async () => {
    tabs()
    await pick('Rename View')
    await wrapper.setProps({
      views: boardViews.map((v) => (v.id === 'sprint' ? { ...v, name: 'Theirs' } : v)),
    })
    await wrapper.find('input').trigger('blur')
    expect(wrapper.emitted('rename')).toBeUndefined()
  })

  it('leaves a touch swipe to scroll the strip', async () => {
    tabs()
    const at = (type: string, x: number) =>
      new PointerEvent(type, { button: 0, clientX: x, pointerType: 'touch' })
    tab(0).element.dispatchEvent(at('pointerdown', 50))
    window.dispatchEvent(at('pointermove', 200))
    window.dispatchEvent(at('pointerup', 200))
    await flushPromises()
    expect(tab(0).attributes('style')).not.toContain('translateX')
    expect(wrapper.emitted('reorder')).toBeUndefined()
  })

  it('drops a rename when the app replaces the views', async () => {
    tabs()
    await pick('Rename View')
    await wrapper.setProps({ views: [boardViews[0]!, boardViews[2]!], active: 'backlog' })
    await flushPromises()
    expect(wrapper.find('input').exists()).toBe(false)
    expect(wrapper.emitted('rename')).toBeUndefined()
    expect(document.activeElement).toBe(tab(0).element)
  })

  it('asks for a new view', async () => {
    tabs()
    await wrapper.findAll('button').at(-1)!.trigger('click')
    expect(wrapper.emitted('create')).toHaveLength(1)
  })

  it('offers a reader the tabs and the unsaved mark only', () => {
    tabs({ canManage: false, dirty: true })
    expect(wrapper.findAll('button')).toHaveLength(boardViews.length)
    expect(wrapper.find('[data-unsaved]').exists()).toBe(true)
  })

  it('reorders by a horizontal drag without selecting', async () => {
    tabs()
    wrapper.findAll<HTMLElement>('[data-slot]').forEach((el) => {
      const left = Number(el.attributes('data-slot')) * 100
      el.element.getBoundingClientRect = () => ({ left, right: left + 100 }) as DOMRect
    })
    const at = (type: string, x: number, y = 0) =>
      window.dispatchEvent(new PointerEvent(type, { clientX: x, clientY: y }))
    await tab(0).trigger('pointerdown', { button: 0, clientX: 50 })
    at('pointermove', 200, 90)
    await flushPromises()
    expect(tab(0).attributes('style')).toContain('translateX(150px)')
    expect(tab(0).attributes('style')).not.toContain('translateY')
    at('pointerup', 200, 90)
    await tab(0).trigger('click', { detail: 1 })
    expect(wrapper.emitted('reorder')).toEqual([[['sprint', 'backlog', 'roadmap', 'mine']]])
    expect(wrapper.emitted('update:active')).toBeUndefined()
    await tab(0).trigger('click')
    expect(wrapper.emitted('update:active')).toEqual([['backlog']])
  })

  it('keeps a dragged tab within the strip and slides the neighbours', () => {
    const spans = [0, 100, 200].map((left) => ({ left, right: left + 100 }))
    const drag = dragTarget(spans, 0, 900)
    expect(drag).toEqual({ from: 0, to: 2, dx: 200, width: 100 })
    expect([1, 2].map((i) => slideBy(drag, i))).toEqual([-100, -100])
  })
})

const menu = (props = {}) =>
  (wrapper = mount(PynBoardViewMenu, {
    props: { view: viewSettings, fields: viewFields, canManage: true, ...props },
    attachTo: document.body,
  }))
const button = (label: string) => wrapper.findAll('button').find((b) => b.text() === label)

describe('PynBoardViewMenu', () => {
  it('reports layout, group, sort, slice and shown fields', async () => {
    menu()
    await button('View')!.trigger('click')
    await flushPromises()
    const last = () => wrapper.emitted('update:view')!.at(-1)![0]
    await wrapper.find('input[value="board"]').setValue(true)
    expect(last()).toMatchObject({ layout: 'board' })
    const [group, sort, slice] = wrapper.findAll('select')
    await group!.setValue('status')
    expect(last()).toMatchObject({ group: 'status' })
    await sort!.setValue('title')
    expect(last()).toMatchObject({ sort: { key: 'title', direction: 'asc' } })
    await slice!.setValue('sprint')
    expect(last()).toMatchObject({ slice: 'sprint' })
    await wrapper.findAll('input[type="checkbox"]').at(-1)!.setValue(true)
    expect(last()).toMatchObject({ hidden: [] })
  })

  it('offers Slice by only with a sliceable field', async () => {
    menu({ fields: viewFields.map((f) => ({ ...f, sliceable: false })) })
    await button('View')!.trigger('click')
    expect(wrapper.find('[role="dialog"]').text()).not.toContain('Slice by')
  })

  it('closes on Escape and on a click elsewhere, restoring focus for Escape', async () => {
    menu()
    const open = async () => {
      await button('View')!.trigger('click')
      await flushPromises()
    }
    await open()
    expect(document.activeElement?.closest('[role="dialog"]')).toBeTruthy()
    await wrapper.find('select').trigger('keydown', { key: 'Escape' })
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
    expect(document.activeElement).toBe(button('View')!.element)
    await open()
    document.body.click()
    await flushPromises()
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
  })

  it('offers Save View and Discard while there are changes, then returns focus to View', async () => {
    menu()
    expect(button('Discard')).toBeUndefined()
    await wrapper.setProps({ dirty: true })
    await button('Save View')!.trigger('click')
    expect(wrapper.emitted('save')).toHaveLength(1)
    const discard = button('Discard')!
    ;(discard.element as HTMLElement).focus()
    await discard.trigger('click')
    expect(wrapper.emitted('discard')).toHaveLength(1)
    await wrapper.setProps({ dirty: false })
    await flushPromises()
    expect(document.activeElement).toBe(button('View')!.element)
  })

  it('keeps focus and ignores clicks while saving, then after a failure', async () => {
    menu({ dirty: true })
    const save = button('Save View')!
    ;(save.element as HTMLElement).focus()
    await wrapper.setProps({ saving: true })
    expect(save.attributes('aria-disabled')).toBe('true')
    expect(save.attributes('disabled')).toBeUndefined()
    await save.trigger('click')
    await button('Discard')!.trigger('click')
    expect(wrapper.emitted('save')).toBeUndefined()
    expect(wrapper.emitted('discard')).toBeUndefined()
    await wrapper.setProps({ saving: false })
    await flushPromises()
    expect(document.activeElement).toBe(save.element)
    expect(save.attributes('aria-disabled')).toBeUndefined()
  })

  it('offers a reader Discard without Save', () => {
    menu({ dirty: true, canManage: false })
    expect(button('Discard')).toBeTruthy()
    expect(button('Save View')).toBeUndefined()
  })
})

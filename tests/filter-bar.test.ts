import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import PynFilterBar from '../src/components/PynFilterBar.vue'
import {
  applyFilterSuggestion,
  filterSegments,
  filterSuggestions,
} from '../src/state/filter-bar.state'
import { filterKeys, filterValues } from '../src/stories/filter-bar-data'

const suggest = (query: string) => filterSuggestions(query, query.length, filterKeys, filterValues)
const inserts = (query: string) => suggest(query).map((s) => s.insert)
const choose = (query: string, index: number) =>
  applyFilterSuggestion(query, query.length, suggest(query)[index]!).query

describe('filter suggestions', () => {
  it('offers keys for a key prefix, and nothing for plain text, numbers or a finished token', () => {
    expect(inserts('st')).toEqual(['status:', 'is:'])
    expect(inserts('-lab')).toEqual(['-label:'])
    for (const query of ['', '-', '14', '#14', 'crash', 'st ', 'nope:', '"st']) {
      expect(inserts(query)).toEqual([])
    }
  })

  it('offers No, Has and Exclude before the values, but not under a negation', () => {
    expect(inserts('status:').slice(0, 4)).toEqual([
      'no:status',
      '-no:status',
      '-status:',
      'status:"To Do"',
    ])
    expect(inserts('-status:')[0]).toBe('-status:"To Do"')
    expect(inserts('is:')).toEqual(['-is:', 'is:open', 'is:closed'])
    expect(inserts('no:')).toContain('no:label')
  })

  it('adds to comma-separated values, quoting those with spaces', () => {
    expect(inserts('status:"In Progress",')).toEqual([
      'status:"In Progress","To Do"',
      'status:"In Progress",Done',
    ])
    expect(inserts('label:bug,good')).toEqual(['label:bug,"good first issue"'])
    expect(inserts('-status:"In Pr')).toEqual(['-status:"In Progress"'])
  })

  it('ranks an exact value first, then prefixes, then the rest', () => {
    const values = { status: ['Not Done', 'Done late', 'Done'].map((value) => ({ value })) }
    const found = filterSuggestions('status:done', 11, filterKeys, values).map((s) => s.label)
    expect(found).toEqual(['Done', 'Done late', 'Not Done'])
  })

  it('replaces only the token at the caret', () => {
    expect(choose('is:open sta', 0)).toBe('is:open status:')
    expect(choose('sprint:@cur', 0)).toBe('sprint:@current ')
    const choice = suggest('sta')[0]!
    expect(applyFilterSuggestion('sta is:open', 3, choice).query).toBe('status: is:open')
  })

  it('highlights the chosen values of known keys only', () => {
    const chosen = filterSegments('-status:"To Do" x:1 12 label:', filterKeys).filter(
      (s) => s.chosen,
    )
    expect(chosen.map((s) => s.text)).toEqual(['"To Do"'])
  })
})

describe('PynFilterBar', () => {
  function bar(props: Record<string, unknown> = {}) {
    const wrapper = mount(PynFilterBar, {
      attachTo: document.body,
      props: {
        modelValue: '',
        keys: filterKeys,
        values: filterValues,
        'onUpdate:modelValue': (modelValue: string) => void wrapper.setProps({ modelValue }),
        ...props,
      },
    })
    return wrapper
  }
  const options = (wrapper: ReturnType<typeof bar>) => wrapper.findAll('[role="option"]')

  it('suggests only while typing, and picks with the keyboard', async () => {
    const wrapper = bar({ modelValue: 'sta' })
    const input = wrapper.get('input')
    await input.trigger('focus')
    await input.trigger('click')
    expect(options(wrapper)).toHaveLength(0)
    await input.setValue('stat')
    expect(input.attributes('aria-expanded')).toBe('true')
    await input.trigger('keydown', { key: 'Enter' })
    await flushPromises()
    expect(input.element.value).toBe('status:')
    await input.trigger('keydown', { key: 'ArrowUp' })
    expect(input.attributes('aria-activedescendant')).toBe(
      options(wrapper).at(-1)!.attributes('id'),
    )
    await input.trigger('keydown', { key: 'Tab' })
    await flushPromises()
    expect(input.element.value).toBe('status:Done ')
    expect(options(wrapper)).toHaveLength(0)
    wrapper.unmount()
  })

  it('leaves Tab alone until a value is typed or an option arrowed to', async () => {
    const wrapper = bar()
    const input = wrapper.get('input')
    for (const query of ['status:', 'status:Done,']) {
      await input.setValue(query)
      const tab = new KeyboardEvent('keydown', { key: 'Tab', cancelable: true })
      input.element.dispatchEvent(tab)
      await flushPromises()
      expect(tab.defaultPrevented).toBe(false)
      expect(input.element.value).toBe(query)
    }
    await input.setValue('status:don')
    await input.trigger('keydown', { key: 'Tab' })
    expect(input.element.value).toBe('status:Done ')
    wrapper.unmount()
  })

  it('ignores the keys of an IME composition', async () => {
    const wrapper = bar()
    const input = wrapper.get('input')
    await input.setValue('stat')
    await input.trigger('keydown', { key: 'Enter', keyCode: 229 })
    expect(input.element.value).toBe('stat')
    wrapper.unmount()
  })

  it('scrolls the active option into view when typing resets it', async () => {
    const seen: string[] = []
    Element.prototype.scrollIntoView = function () {
      seen.push(this.id)
    }
    const wrapper = bar()
    await wrapper.get('input').setValue('status:')
    await flushPromises()
    expect(seen).toEqual([options(wrapper)[0]!.attributes('id')])
    wrapper.unmount()
    delete (Element.prototype as Partial<Element>).scrollIntoView
  })

  it('follows the input scroll when the query is set from outside', async () => {
    const wrapper = bar({ modelValue: 'is:open' })
    const input = wrapper.get('input').element
    const scrolled = vi.spyOn(input, 'scrollLeft', 'get').mockReturnValue(12)
    await wrapper.setProps({ modelValue: 'is:closed' })
    await flushPromises()
    expect(wrapper.html()).toContain('translateX(-12px)')
    scrolled.mockRestore()
    wrapper.unmount()
  })

  it('keeps focus on a press anywhere in the list', async () => {
    const wrapper = bar()
    await wrapper.get('input').setValue('status:')
    const press = new MouseEvent('mousedown', { bubbles: true, cancelable: true })
    wrapper.get('[role="listbox"]').element.dispatchEvent(press)
    expect(press.defaultPrevented).toBe(true)
    wrapper.unmount()
  })

  it('closes on Escape and asks for values it was not given', async () => {
    const wrapper = bar({ values: {} })
    const input = wrapper.get('input')
    await input.setValue('label:')
    expect(wrapper.emitted('requestValues')).toEqual([['label']])
    await input.trigger('keydown', { key: 'Escape' })
    expect(input.attributes('aria-expanded')).toBe('false')
    wrapper.unmount()
  })

  it('shows the count and clears the query', async () => {
    const wrapper = bar({ modelValue: 'is:open', count: 2 })
    expect(wrapper.get('[role="status"]').text()).toContain('2 matching items')
    await wrapper.get('button').trigger('click')
    expect(wrapper.emitted('update:modelValue')).toEqual([['']])
    expect(wrapper.find('button').exists()).toBe(false)
    wrapper.unmount()
  })
})

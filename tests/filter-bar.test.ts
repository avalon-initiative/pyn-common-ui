import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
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

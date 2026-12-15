import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { PynPermissionFields, PynRepoPicker } from '../src'
import { AGENT_RESOURCES } from '../src'
import { openList } from './pick-helpers'

const mounted: ReturnType<typeof mount>[] = []
afterEach(() => mounted.splice(0).forEach((w) => w.unmount()))
const make = (component: object, props: object) => {
  const w = mount(component, { props, attachTo: document.body })
  mounted.push(w)
  return w
}

const repos = [
  { name: 'acme/game', visibility: 'private' as const },
  { name: 'acme/site', visibility: 'public' as const, note: 'read only for you in acme/site' },
  'alice/notes',
]

describe('PynRepoPicker', () => {
  it('shows the count on the button and a chip with a way to remove it', async () => {
    const w = make(PynRepoPicker, { repos, modelValue: ['acme/site'] })
    const button = w.find('button[aria-haspopup=listbox]')
    expect(button.find('[data-test=count]').text()).toBe('1')
    const chip = w.find('[data-test=chip]')
    expect(chip.text()).toContain('Public')
    expect(chip.text()).toContain('read only for you in acme/site')
    await chip.find('button').trigger('click')
    expect(w.emitted('update:modelValue')![0]).toEqual([[]])
  })

  it('filters by owner and name, marks visibility and checks the chosen', async () => {
    const w = make(PynRepoPicker, { repos, modelValue: ['acme/game'] })
    await openList(w, 'Select repositories')
    const options = w.findAll('[role=option]')
    expect(options.map((o) => o.attributes('aria-selected'))).toEqual(['true', 'false', 'false'])
    expect(options[0].text()).toContain('Private')
    await w.find('[role=combobox]').setValue('alice')
    expect(w.findAll('[role=option]')).toHaveLength(1)
    await w.find('[role=combobox]').setValue('zzz')
    expect(w.text()).toContain('No repositories match.')
    expect(w.emitted('search')!.at(-1)).toEqual(['zzz'])
  })

  it('moves with the arrow keys, picks with Enter and closes with Escape back to the button', async () => {
    const w = make(PynRepoPicker, { repos, modelValue: [] })
    const button = w.find('button[aria-haspopup=listbox]')
    await button.trigger('keydown', { key: 'ArrowDown' })
    const field = w.find('[role=combobox]')
    expect(document.activeElement).toBe(field.element)
    await field.trigger('keydown', { key: 'ArrowDown' })
    expect(field.attributes('aria-activedescendant')).toBe(
      w.findAll('[role=option]')[1].attributes('id'),
    )
    await field.trigger('keydown', { key: 'Enter' })
    expect(w.emitted('update:modelValue')![0]).toEqual([['acme/site']])
    await field.trigger('keydown', { key: 'Escape' })
    expect(w.find('[role=listbox]').exists()).toBe(false)
    expect(document.activeElement).toBe(button.element)
  })

  it('asks the page for more when the list is longer than what is loaded', async () => {
    const w = make(PynRepoPicker, { repos, modelValue: [], hasMore: true })
    await openList(w, 'Select repositories')
    await w
      .findAll('button')
      .find((b) => b.text() === 'Show more repositories')!
      .trigger('click')
    expect(w.emitted('more')).toHaveLength(1)
  })
})

describe('PynPickerList focus', () => {
  it('stays open on Tab so Show more is reachable, and closes when focus leaves', async () => {
    const w = make(PynRepoPicker, { repos, modelValue: [], hasMore: true })
    await openList(w, 'Select repositories')
    await w.find('[role=combobox]').trigger('keydown', { key: 'Tab' })
    expect(w.find('[role=listbox]').exists()).toBe(true)
    const more = w.findAll('button').find((b) => b.text() === 'Show more repositories')!
    await more.trigger('focusout', { relatedTarget: w.find('[role=combobox]').element })
    expect(w.find('[role=listbox]').exists()).toBe(true)
    await more.trigger('focusout', { relatedTarget: document.body })
    expect(w.find('[role=listbox]').exists()).toBe(false)
  })
})

describe('PynRepoPicker chosen marks', () => {
  it('keeps the visibility and note of a chosen repository the list no longer shows', async () => {
    const w = make(PynRepoPicker, { repos, modelValue: ['acme/site'] })
    await w.setProps({ repos: [{ name: 'acme/game' }], filter: false } as never)
    const chip = w.find('[data-test=chip]')
    expect(chip.text()).toContain('Public')
    expect(chip.text()).toContain('read only for you in acme/site')
  })
})

describe('PynPermissionFields', () => {
  it('adds and removes rows from the list and starts at the lowest level', async () => {
    const w = make(PynPermissionFields, { resources: AGENT_RESOURCES, modelValue: {} })
    await openList(w, 'Add permissions')
    await w
      .findAll('[role=option]')
      .find((o) => o.text().startsWith('Settings'))!
      .trigger('click')
    expect(w.emitted('update:modelValue')![0]![0]).toMatchObject({
      administration: 'read',
      contents: '',
    })
    expect(w.text()).not.toContain('Metadata\n')
  })
})

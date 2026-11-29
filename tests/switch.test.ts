import { mount } from '@vue/test-utils'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { PynSettingsToggle, PynSwitch } from '../src/index'

describe('PynSwitch', () => {
  it('is a labelled switch that reports its state', async () => {
    const w = mount(PynSwitch, { props: { label: 'Create as draft', modelValue: false } })
    const input = w.find('input')
    expect(input.attributes('role')).toBe('switch')
    expect(input.attributes('aria-checked')).toBe('false')
    expect(w.find('label').text()).toBe('Create as draft')
    await w.setProps({ modelValue: true })
    expect(input.attributes('aria-checked')).toBe('true')
    expect((input.element as HTMLInputElement).checked).toBe(true)
  })

  it('toggles on change, as Space does, and on Enter', async () => {
    const w = mount(PynSwitch, { props: { label: 'x' } })
    await w.find('input').setValue(true)
    expect(w.emitted('update:modelValue')).toEqual([[true]])
    await w.setProps({ modelValue: true })
    const enter = new KeyboardEvent('keydown', { key: 'Enter', cancelable: true })
    w.find('input').element.dispatchEvent(enter)
    expect(enter.defaultPrevented).toBe(true)
    expect(w.emitted('update:modelValue')![1]).toEqual([false])
  })

  it('ignores Enter while disabled', async () => {
    const w = mount(PynSwitch, { props: { label: 'x', disabled: true } })
    expect(w.find('input').attributes('disabled')).toBeDefined()
    await w.find('input').trigger('keydown', { key: 'Enter' })
    expect(w.emitted('update:modelValue')).toBeUndefined()
  })

  it('puts attributes on the input and the class on the wrapper', () => {
    const w = mount(PynSwitch, {
      props: { label: 'x' },
      attrs: { class: 'outer', 'data-draft': '', id: 'sw' },
    })
    expect(w.classes()).toContain('outer')
    expect(w.find('input').attributes('data-draft')).toBeDefined()
    expect(w.find('input').attributes('id')).toBe('sw')
    expect(w.find('input').classes()).not.toContain('outer')
  })

  it('renders no label element without a label, for an outside label or aria-label', () => {
    const w = mount(PynSwitch, { attrs: { 'aria-label': 'Notifications' } })
    expect(w.find('label').exists()).toBe(false)
    expect(w.find('input').attributes('aria-label')).toBe('Notifications')
  })

  it('backs the settings toggle, named by its title', async () => {
    const w = mount(PynSettingsToggle, { props: { title: 'Allow forks' } })
    const input = w.find('input[role=switch]')
    expect(w.find(`label[for="${input.attributes('id')}"]`).text()).toBe('Allow forks')
    await input.setValue(true)
    expect(w.emitted('update:modelValue')).toEqual([[true]])
  })

  it('draws a focus ring', () => {
    expect(readFileSync('src/styles/PynSwitch.module.scss', 'utf8')).toContain('m.focus-ring')
  })
})

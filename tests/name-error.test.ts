import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { PynForkForm, PynRepoForm } from '../src'

const MESSAGE = '"/" is not allowed.'
const repo = { name: 'game', visibility: 'private' as const, lease_hours: 8 }
const source = { owner: 'studio', name: 'game' }

describe.each([
  ['PynRepoForm creating', PynRepoForm, { owner: 'alice', steps: true }],
  ['PynRepoForm editing', PynRepoForm, { owner: 'alice', repo }],
  ['PynForkForm', PynForkForm, { source, owner: 'alice' }],
])('%s name error', (_, form, props) => {
  const open = (extra: object = {}) => {
    const w = mount(form as typeof PynForkForm, { props: { ...props, ...extra } as never })
    const input = w
      .findAll('input')
      .find((i) => i.attributes('required') !== undefined && !i.attributes('readonly'))!
    return { w, input }
  }

  it('marks the field, describes it with the message and blocks submit', async () => {
    const { w, input } = open({ nameMessage: MESSAGE })
    expect(input.attributes('aria-invalid')).toBe('true')
    const described = input.attributes('aria-describedby')!
    expect(w.find(`[id="${described}"]`).text()).toBe(MESSAGE)
    expect(w.find('button[type=submit]').attributes('disabled')).toBeDefined()
    await w.find('form').trigger('submit')
    expect(w.emitted('submit')).toBeUndefined()
  })

  it('has no error state without a message and does not cut a long name', async () => {
    const { w, input } = open()
    expect(input.attributes('aria-invalid')).toBeUndefined()
    expect(input.attributes('maxlength')).toBeUndefined()
    expect(w.find('button[type=submit]').attributes('disabled')).toBeUndefined()
  })
})

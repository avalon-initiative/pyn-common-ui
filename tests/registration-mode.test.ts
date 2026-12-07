import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { PynRegistrationMode } from '../src'
import type { RegistrationMode } from '../src'

const make = (registration: RegistrationMode, props = {}) =>
  mount(PynRegistrationMode, {
    props: { registration, ...props },
    global: { stubs: { teleport: true } },
  })
type Wrapper = ReturnType<typeof make>

const pick = (w: Wrapper, mode: RegistrationMode) => w.find(`input[value="${mode}"]`).setValue()
const save = 'button[type="submit"]'
const warned = (w: Wrapper) => w.text().includes('Sign-up is unprotected')

describe('PynRegistrationMode', () => {
  it('warns only when open with neither protection', async () => {
    const w = make('open', { emailVerification: false, approval: false })
    expect(warned(w)).toBe(true)
    await w.setProps({ approval: true })
    expect(warned(w)).toBe(false)
    await w.setProps({ approval: false, emailVerification: true })
    expect(warned(w)).toBe(false)
    expect(w.find('[data-protections]').text()).toBe(
      'Email verificationOnAdministrator approvalOff',
    )
  })

  it('does not report the protections as off while registration is not open', () => {
    const w = make('invite', { emailVerification: false, approval: false })
    expect(warned(w)).toBe(false)
    expect(w.find('[data-protections]').exists()).toBe(false)
    expect(w.find('[data-protections-unknown]').exists()).toBe(true)
  })

  it('emits a narrower mode directly', async () => {
    const w = make('invite')
    expect(w.find(save).attributes('disabled')).toBeDefined()
    await pick(w, 'closed')
    await w.find('form').trigger('submit')
    expect(w.emitted('change')).toEqual([['closed']])
  })

  it('confirms before opening registration', async () => {
    const w = make('closed')
    await pick(w, 'open')
    await w.find('form').trigger('submit')
    expect(w.emitted('change')).toBeUndefined()
    await w
      .findAll('button')
      .find((b) => b.text() === 'Open registration')!
      .trigger('click')
    expect(w.emitted('change')).toEqual([['open']])
  })

  it('keeps the choice after a refusal and follows the mode in force', async () => {
    const w = make('invite')
    const checked = () => (w.find('input:checked').element as HTMLInputElement).value
    await pick(w, 'closed')
    await w.setProps({ error: 'Confirm with a second factor first, then try again.' })
    expect(checked()).toBe('closed')
    expect(w.find('[role="alert"]').text()).toContain('second factor')
    await w.setProps({ registration: 'open', error: undefined })
    expect(checked()).toBe('open')
  })

  it.each(['busy', 'readonly'])('disables the change while %s', (flag) => {
    const w = make('invite', { [flag]: true })
    expect(w.find('fieldset').attributes('disabled')).toBeDefined()
    expect(w.find(save).attributes('disabled')).toBeDefined()
  })
})

// Password reset components: always the same sent message, link states, local checks.
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import PynPasswordResetForm from '../src/components/PynPasswordResetForm.vue'
import PynPasswordResetRequest from '../src/components/PynPasswordResetRequest.vue'
import PynSignIn from '../src/components/PynSignIn.vue'
import PynTroubleSigningIn from '../src/components/PynTroubleSigningIn.vue'

describe('request form', () => {
  it('emits the trimmed account and shows one message once sent', async () => {
    const w = mount(PynPasswordResetRequest)
    await w.get('input').setValue('  lv@example.com ')
    await w.get('form').trigger('submit')
    expect(w.emitted('submit')![0]).toEqual(['lv@example.com'])
    await w.setProps({ sent: true })
    expect(w.get('[data-sent]').text()).toContain('30 minutes')
    expect(w.find('form').exists()).toBe(false)
  })
  it('says when to retry, or that it is off', async () => {
    const w = mount(PynPasswordResetRequest, { props: { rateLimited: true, retryAfter: 600 } })
    expect(w.get('[role="alert"]').text()).toContain('10 minutes')
    await w.setProps({ rateLimited: false, unavailable: true })
    expect(w.find('[data-unavailable]').exists()).toBe(true)
  })
})

describe('new password form', () => {
  const fill = async (w: ReturnType<typeof mount>, a: string, b: string) => {
    const [x, y] = w.findAll('input')
    await x.setValue(a)
    await y.setValue(b)
    await w.get('form').trigger('submit')
  }
  it('does not submit a mismatch or a short password', async () => {
    const w = mount(PynPasswordResetForm, { props: { minLength: 8 } })
    await fill(w, 'longenough1', 'other')
    expect(w.emitted('submit')).toBeUndefined()
    await fill(w, 'short', 'short')
    expect(w.get('[data-problem]').text()).toContain('8 characters')
    await fill(w, 'longenough1', 'longenough1')
    expect(w.emitted('submit')![0]).toEqual(['longenough1'])
  })
  it('shows the server weak-password message and keeps the form', () => {
    const w = mount(PynPasswordResetForm, { props: { weakMessage: 'Too weak.' } })
    expect(w.get('[data-problem]').text()).toBe('Too weak.')
  })
  it('offers a new link when the link is invalid', async () => {
    const w = mount(PynPasswordResetForm, { props: { invalidLink: true } })
    expect(w.find('form').exists()).toBe(false)
    await w.get('button').trigger('click')
    expect(w.emitted('requestNew')).toHaveLength(1)
  })
})

describe('sign-in and trouble page', () => {
  it('shows the forgot link only when given', async () => {
    const w = mount(PynSignIn, { props: { registration: 'closed' } })
    expect(w.find('[data-forgot-password]').exists()).toBe(false)
    await w.setProps({ forgotPasswordHref: '/forgot-password' })
    expect(w.get('[data-forgot-password]').attributes('href')).toBe('/forgot-password')
  })
  it('lists the reset option only when on', async () => {
    const w = mount(PynTroubleSigningIn, { props: { supportLink: { href: '/s' } } })
    expect(w.find('[data-forgot]').exists()).toBe(false)
    expect(w.get('[data-support]').text()).toBe('Contact support')
    await w.setProps({ forgotPasswordHref: '/f' })
    expect(w.find('[data-forgot]').exists()).toBe(true)
  })
})

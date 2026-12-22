// Password reset components: always the same sent message, link states, local checks.
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import { describe, expect, it, vi } from 'vitest'
import PynPasswordResetForm from '../src/components/PynPasswordResetForm.vue'
import PynPasswordResetRequest from '../src/components/PynPasswordResetRequest.vue'
import { translate } from '../src/state/i18n.state'
import PynSignIn from '../src/components/PynSignIn.vue'
import PynTroubleSigningIn from '../src/components/PynTroubleSigningIn.vue'

describe('request form', () => {
  it('emits the trimmed account and replaces the form with a status once sent', async () => {
    const w = mount(PynPasswordResetRequest)
    expect(w.get('input').attributes('autocomplete')).toBe('username')
    await w.get('input').setValue('  lv@example.com ')
    await w.get('form').trigger('submit')
    expect(w.emitted('submit')![0]).toEqual(['lv@example.com'])
    await w.setProps({ sent: true })
    expect(w.get('[data-sent]').attributes('role')).toBe('status')
    expect(w.find('form').exists()).toBe(false)
  })
  it('renders the same DOM for the sent state whatever else the caller reports', async () => {
    const html = (props: Record<string, unknown>) =>
      mount(PynPasswordResetRequest, { props: { sent: true, ...props } }).html()
    const base = html({})
    expect(html({ initialAccount: 'someone@example.com' })).toBe(base)
    expect(html({ unavailable: true })).toBe(base)
    expect(html({ rateLimited: true, retryAfter: 600 })).toBe(base)
    expect(html({ failed: true })).toBe(base)
  })
  it('shows one alert by precedence: unavailable, rateLimited, then failed', async () => {
    const w = mount(PynPasswordResetRequest, {
      props: { unavailable: true, rateLimited: true, failed: true },
    })
    expect(w.findAll('[role="alert"]')).toHaveLength(1)
    expect(w.find('[data-unavailable]').exists()).toBe(true)
    await w.setProps({ unavailable: false })
    expect(w.find('[data-rate-limited]').exists()).toBe(true)
    await w.setProps({ rateLimited: false })
    expect(w.get('[data-failed]').attributes('role')).toBe('alert')
  })
  it('focuses the alert on mount, on a change and after each busy period', async () => {
    const w = mount(PynPasswordResetRequest, { props: { failed: true }, attachTo: document.body })
    await nextTick()
    await nextTick()
    const alert = w.get('[data-failed]').element
    expect(document.activeElement).toBe(alert)
    ;(alert as HTMLElement).blur()
    await w.setProps({ busy: true })
    await w.setProps({ busy: false })
    await nextTick()
    await nextTick()
    expect(document.activeElement).toBe(alert)
    await w.setProps({ failed: false })
    await w.setProps({ rateLimited: true })
    await nextTick()
    await nextTick()
    expect(document.activeElement).toBe(w.get('[data-rate-limited]').element)
    w.unmount()
  })
  it('marks rate limit and unavailable as alerts', async () => {
    const w = mount(PynPasswordResetRequest, { props: { rateLimited: true, retryAfter: 600 } })
    expect(w.get('[data-rate-limited]').attributes('role')).toBe('alert')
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
  const mountForm = (props: Record<string, unknown> = {}) =>
    mount(PynPasswordResetForm, { props, attachTo: document.body })

  it('marks both fields as new-password', () => {
    const w = mountForm()
    for (const input of w.findAll('input')) {
      expect(input.attributes('autocomplete')).toBe('new-password')
      expect(input.attributes('type')).toBe('password')
    }
    w.unmount()
  })
  it('submits only the password, and only when valid', async () => {
    const w = mountForm({ minLength: 8 })
    await fill(w, 'longenough1', 'other')
    await fill(w, 'short', 'short')
    await fill(w, '', '')
    await fill(w, 'longenough1', '')
    expect(w.emitted('submit')).toBeUndefined()
    await fill(w, 'longenough1', 'longenough1')
    expect(w.emitted('submit')).toEqual([['longenough1']])
    w.unmount()
  })
  it.each([
    ['a mismatch', 'longenough1', 'other'],
    ['a short password', 'short', 'short'],
    ['an empty password', '', ''],
    ['an empty confirmation', 'longenough1', ''],
  ])('reports %s in the alert and moves focus to it', async (_n, a, b) => {
    const w = mountForm({ minLength: 8 })
    await fill(w, a, b)
    const alert = w.get('[data-problem]')
    expect(alert.attributes('role')).toBe('alert')
    expect(alert.text()).not.toBe('')
    expect(document.activeElement).toBe(alert.element)
    w.unmount()
  })
  it('moves focus again on every failed submit, even with the same message', async () => {
    const w = mountForm({ minLength: 8 })
    await fill(w, 'short', 'short')
    const alert = w.get('[data-problem]')
    ;(document.activeElement as HTMLElement).blur()
    await fill(w, 'short', 'short')
    expect(document.activeElement).toBe(alert.element)
    w.unmount()
  })
  it('shows the server weak-password message, keeps the form and focuses it', async () => {
    const w = mountForm({ weakMessage: 'Too weak.' })
    await nextTick()
    const alert = w.get('[data-problem]')
    expect(alert.text()).toBe('Too weak.')
    expect(document.activeElement).toBe(alert.element)
    ;(document.activeElement as HTMLElement).blur()
    await w.setProps({ busy: true })
    await w.setProps({ busy: false })
    await nextTick()
    expect(document.activeElement).toBe(alert.element)
    w.unmount()
  })
  it.each([
    ['rateLimited', { rateLimited: true, retryAfter: 120 }, 'data-rate-limited'],
    ['failed', { failed: true }, 'data-failed'],
  ])(
    'shows %s in the alert, drops weakMessage, keeps the form and refocuses',
    async (_n, props, attr) => {
      const w = mountForm({ ...props, weakMessage: 'Too weak.' })
      await nextTick()
      const alert = w.get(`[${attr}]`)
      expect(alert.attributes('role')).toBe('alert')
      expect(alert.text()).not.toContain('Too weak.')
      expect(w.find('form').exists()).toBe(true)
      expect(document.activeElement).toBe(alert.element)
      ;(document.activeElement as HTMLElement).blur()
      await w.setProps({ busy: true })
      await w.setProps({ busy: false })
      await nextTick()
      expect(document.activeElement).toBe(alert.element)
      w.unmount()
    },
  )
  it('shows one state by precedence: link, unavailable, local check, rate limit, failure, weak', async () => {
    const link = mountForm({ invalidLink: true, unavailable: true })
    expect(link.find('[data-invalid-link]').exists()).toBe(true)
    expect(link.find('[data-unavailable]').exists()).toBe(false)
    link.unmount()
    const status = mountForm({ rateLimited: true, failed: true, weakMessage: 'Too weak.' })
    expect(status.find('[data-rate-limited]').exists()).toBe(true)
    expect(status.find('[data-failed]').exists()).toBe(false)
    status.unmount()
    const local = mountForm({ rateLimited: true, minLength: 8 })
    await fill(local, 'abc', 'abc')
    const alert = local.get('[data-problem]')
    expect(alert.attributes('data-rate-limited')).toBeUndefined()
    expect(alert.text()).not.toBe(translate('passwordReset.request.rateLimitedLater'))
    local.unmount()
  })
  it('chooses the retry text by retryAfter: later without it, singular and plural by minutes', () => {
    const text = (retryAfter?: number) => {
      const w = mountForm({ rateLimited: true, retryAfter })
      const out = w.get('[data-rate-limited]').text()
      w.unmount()
      return out
    }
    const later = translate('passwordReset.request.rateLimitedLater')
    expect(text()).toBe(later)
    expect(text(0)).toBe(later)
    expect(text(60)).not.toBe(later)
    expect(text(60)).not.toBe(text(120))
  })
  it('moves focus once when unavailable and an error arrive together', async () => {
    const w = mountForm()
    const spy = vi.spyOn(HTMLElement.prototype, 'focus')
    await w.setProps({ unavailable: true, failed: true })
    await nextTick()
    await nextTick()
    expect(spy).toHaveBeenCalledTimes(1)
    spy.mockRestore()
    w.unmount()
  })
  it('moves focus when a failure arrives after mount', async () => {
    const w = mountForm()
    await w.setProps({ failed: true })
    await nextTick()
    expect(document.activeElement).toBe(w.get('[data-failed]').element)
    w.unmount()
  })
  it('replaces the form when reset is off on the server and focuses the alert', async () => {
    const w = mountForm({ unavailable: true })
    await nextTick()
    expect(w.find('form').exists()).toBe(false)
    const alert = w.get('[data-unavailable]')
    expect(alert.attributes('role')).toBe('alert')
    expect(document.activeElement).toBe(alert.element)
    w.unmount()
  })
  it('offers a new link and focuses the alert when the link is invalid', async () => {
    const w = mountForm({ invalidLink: true })
    await nextTick()
    expect(w.find('form').exists()).toBe(false)
    const alert = w.get('[data-invalid-link]')
    expect(alert.attributes('role')).toBe('alert')
    expect(document.activeElement).toBe(alert.element)
    await w.get('button').trigger('click')
    expect(w.emitted('requestNew')).toHaveLength(1)
    w.unmount()
  })
  it('moves focus when the link becomes invalid after mount', async () => {
    const w = mountForm()
    await w.setProps({ invalidLink: true })
    await nextTick()
    expect(document.activeElement).toBe(w.get('[data-invalid-link]').element)
    w.unmount()
  })
  it('describes the first field by the rules and keeps the mismatch out of the label', async () => {
    const w = mountForm({ rules: ['One', 'Two'] })
    const [first, second] = w.findAll('input')
    const rules = w.get('ul')
    expect(first.attributes('aria-describedby')).toContain(rules.attributes('id'))
    await first.setValue('abc')
    await second.setValue('abd')
    const message = w.get('label:has(input[aria-invalid]) ~ [role="alert"]')
    expect(second.attributes('aria-invalid')).toBe('true')
    expect(second.attributes('aria-describedby')).toBe(message.attributes('id'))
    expect(second.element.closest('label')!.contains(message.element)).toBe(false)
    w.unmount()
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

import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  PynCopyButton,
  PynInvites,
  PynRecoveryCodes,
  PynSecretReveal,
  PynServerInvitations,
  PynTokens,
  PynTotpEnrolment,
} from '../src'

function clipboard(writeText = vi.fn().mockResolvedValue(undefined)) {
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
  return writeText
}

afterEach(() => {
  Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true })
})

describe('copying a secret that is shown once', () => {
  const enrolment = { secret: 'JBSWY3DPEHPK3PXP', uri: 'otpauth://totp/a?secret=JBSWY3DPEHPK3PXP' }

  it.each([
    ['token', PynTokens, { tokens: [], secret: 'pyn_abc' }, 'Copy token', 'pyn_abc'],
    ['signing secret', PynSecretReveal, { secret: 'whsec_a' }, 'Copy signing secret', 'whsec_a'],
    [
      'invitation',
      PynInvites,
      { invites: [], roles: ['reader'], code: 'pyni_a' },
      'Copy invitation code',
      'pyni_a',
    ],
    [
      'server invitation',
      PynServerInvitations,
      { invitations: [], created: 'pyni_b' },
      'Copy invitation code',
      'pyni_b',
    ],
    [
      'recovery codes',
      PynRecoveryCodes,
      { codes: ['aa-11', 'bb-22'] },
      'Copy recovery codes',
      'aa-11\nbb-22',
    ],
    [
      'setup key',
      PynTotpEnrolment,
      { enrolment },
      'Copy key for the authenticator app',
      enrolment.secret,
    ],
  ])('copies the %s and says so', async (_, component, props, name, value) => {
    const writeText = clipboard()
    const w = mount(component as typeof PynSecretReveal, { props: props as never })
    const button = w.get(`button[aria-label="${name}"]`)
    await button.trigger('click')
    await flushPromises()
    expect(writeText).toHaveBeenCalledWith(value)
    expect(button.text()).toBe('Copied')
    expect(button.element.nextElementSibling?.textContent).toBe('Copied')
  })

  it('says the clipboard refused, and forgets that for a new value', async () => {
    clipboard(vi.fn().mockRejectedValue(new Error('denied')))
    document.execCommand = () => false
    const w = mount(PynCopyButton, { props: { text: 'one' } })
    await w.get('button').trigger('click')
    await flushPromises()
    expect(w.get('[role="status"]').text()).toContain('Could not copy')
    expect(w.get('button').text()).toBe('Copy')
    await w.setProps({ text: 'two' })
    expect(w.get('[role="status"]').text()).toBe('')
  })

  it.each([
    ['token', PynTokens, { tokens: [], secret: 'pyn_abc' }],
    ['invitation', PynInvites, { invites: [], roles: ['reader'], code: 'pyni_a' }],
    ['server invitation', PynServerInvitations, { invitations: [], created: 'pyni_b' }],
    ['recovery codes', PynRecoveryCodes, { codes: ['pyn_abc', 'pyni_a'] }],
  ])('keeps the %s out of every live region', async (_, component, props) => {
    clipboard()
    const w = mount(component as typeof PynSecretReveal, { props: props as never })
    await w.get('button[aria-label^="Copy"]').trigger('click')
    await flushPromises()
    const live = w.findAll('[role="status"], [role="alert"], [aria-live]')
    expect(live.length).toBeGreaterThan(0)
    for (const region of live) {
      expect(region.text()).not.toMatch(/pyn_abc|pyni_[ab]/)
      expect(region.element.parentElement?.closest('[role="status"], [aria-live]')).toBeNull()
    }
  })

  it('shows the sign-up link when the clipboard refuses it', async () => {
    clipboard(vi.fn().mockRejectedValue(new Error('denied')))
    document.execCommand = () => false
    const link = 'https://example.test/join#invite=pyni_b'
    const w = mount(PynSecretReveal, { props: { secret: 'pyni_b', link } })
    expect(w.text()).not.toContain(link)
    await w.get('[data-copy-link]').trigger('click')
    await flushPromises()
    expect(w.get('[data-link]').text()).toBe(link)
    await w.setProps({ link: `${link}2` })
    expect(w.find('[data-link]').exists()).toBe(false)
  })
})

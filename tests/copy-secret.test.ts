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
})

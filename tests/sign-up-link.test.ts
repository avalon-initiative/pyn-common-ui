import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import PynServerInvitations from '../src/components/PynServerInvitations.vue'
import PynSignIn from '../src/components/PynSignIn.vue'

const register = { registration: 'invite' as const, initialView: 'register' as const }

describe('PynSignIn from a sign-up link', () => {
  it('prefills the invitation code and submits it', async () => {
    const w = mount(PynSignIn, { props: { ...register, initialInvite: 'pynv_abc' } })
    const inputs = w.findAll('input')
    expect(inputs.map((i) => (i.element as HTMLInputElement).value)).toContain('pynv_abc')
    await inputs[0]!.setValue('wendy')
    await inputs[1]!.setValue('a long password')
    await inputs[2]!.setValue('a long password')
    await w.find('form').trigger('submit')
    expect(w.emitted('register')?.[0]).toMatchObject([{ invite: 'pynv_abc' }])
  })

  it('shows the password rule under the field before any submit, only when registering', () => {
    const passwordHint = 'At least 10 characters.'
    const w = mount(PynSignIn, { props: { ...register, passwordHint } })
    const hint = w.get('[data-password-hint]')
    expect(hint.text()).toBe(passwordHint)
    const field = w.get('input[type=password]')
    expect(field.attributes('aria-describedby')).toBe(hint.attributes('id'))
    const signIn = mount(PynSignIn, { props: { registration: 'invite', passwordHint } })
    expect(signIn.find('[data-password-hint]').exists()).toBe(false)
  })

  it('does not promise a password reset in the email help', () => {
    const w = mount(PynSignIn, { props: register })
    expect(w.get('[data-email-hint]').text()).not.toMatch(/reset/i)
  })
})

describe('PynServerInvitations sign-up link', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('copies a link that carries the new code in its fragment', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    const w = mount(PynServerInvitations, {
      props: { invitations: [], created: 'pynv_abc', signUpUrl: 'https://pyn.example/signup' },
    })
    const button = w.get('[data-copy-link]')
    expect(button.text()).toBe('Copy sign-up link')
    await button.trigger('click')
    await flushPromises()
    expect(writeText).toHaveBeenCalledWith('https://pyn.example/signup#invite=pynv_abc')
    expect(button.text()).toBe('Copied')
  })

  it('offers no link without a sign-up page', () => {
    const w = mount(PynServerInvitations, { props: { invitations: [], created: 'pynv_abc' } })
    expect(w.find('[data-copy-link]').exists()).toBe(false)
  })
})

import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import PynSignIn from '../src/components/PynSignIn.vue'

const inviteLink = { label: 'Request an invite', href: '/request-invite' }

describe('PynSignIn home and invite links', () => {
  it('links the logo home only when given an address', () => {
    expect(
      mount(PynSignIn, { props: { registration: 'open' } })
        .find('[data-logo] a')
        .exists(),
    ).toBe(false)
    const w = mount(PynSignIn, { props: { registration: 'open', homeHref: '/' } })
    const home = w.get('[data-logo] a')
    expect(home.attributes('href')).toBe('/')
    expect(home.attributes('aria-label')).toBe('Home')
    const named = mount(PynSignIn, {
      props: { registration: 'open', homeHref: '/', homeLabel: 'Back to Acme' },
    })
    expect(named.get('[data-logo] a').attributes('aria-label')).toBe('Back to Acme')
  })

  it('offers the invite request beside the invitation on an invite-only server', () => {
    const w = mount(PynSignIn, { props: { registration: 'invite', inviteLink } })
    const link = w.get('[data-invite-link]')
    expect(link.attributes('href')).toBe('/request-invite')
    expect(link.text()).toBe('Request an invite')
    expect(link.element.parentElement?.textContent).toContain('I have an invitation')
  })

  it.each([
    { registration: 'open' as const },
    { registration: 'closed' as const },
    { registration: 'invite' as const, initialView: 'register' as const },
  ])('hides the invite request for %o', (props) => {
    const w = mount(PynSignIn, { props: { ...props, inviteLink } })
    expect(w.find('[data-invite-link]').exists()).toBe(false)
  })
})

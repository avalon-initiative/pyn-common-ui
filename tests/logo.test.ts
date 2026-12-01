// Render tests for PynLogo and where the layout uses it.
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import icon from '../src/assets/logo/pyn-icon.svg'
import horizontalDark from '../src/assets/logo/pyn-logo-horizontal-dark.svg'
import horizontalLight from '../src/assets/logo/pyn-logo-horizontal-light.svg'
import stackedDark from '../src/assets/logo/pyn-logo-stacked-dark.svg'
import markSmall from '../src/assets/logo/pyn-mark-small.svg'
import mark from '../src/assets/logo/pyn-mark.svg'
import PynLogo from '../src/components/PynLogo.vue'
import PynSignIn from '../src/components/PynSignIn.vue'
import PynTopBar from '../src/components/PynTopBar.vue'

const srcs = (w: ReturnType<typeof mount>) => w.findAll('img').map((i) => i.attributes('src'))

describe('PynLogo', () => {
  it('draws the mark as one image named PYN', () => {
    const w = mount(PynLogo)
    const root = w.get('span')
    expect(root.attributes('role')).toBe('img')
    expect(root.attributes('aria-label')).toBe('PYN')
    expect(srcs(w)).toEqual([mark])
    expect(w.get('img').attributes('alt')).toBe('')
    expect(w.get('img').attributes('style')).toContain('height: 32px')
  })

  it('gives the full logo one image per theme unless the tone is pinned', () => {
    const auto = mount(PynLogo, { props: { variant: 'full' } })
    expect(auto.findAll('img').map((i) => i.attributes('data-tone'))).toEqual(['light', 'dark'])
    expect(srcs(auto)).toEqual([horizontalLight, horizontalDark])
    const pinned = mount(PynLogo, { props: { variant: 'full', layout: 'stacked', tone: 'dark' } })
    expect(srcs(pinned)).toEqual([stackedDark])
  })

  it('uses the simplified mark when compact, dropping the wordmark', () => {
    const w = mount(PynLogo, { props: { variant: 'full', compact: true, size: '1.25rem' } })
    expect(srcs(w)).toEqual([markSmall])
    expect(w.get('img').attributes('style')).toContain('height: 1.25rem')
  })

  it('draws the app icon tile', () => {
    const w = mount(PynLogo, { props: { variant: 'icon' } })
    expect(srcs(w)).toEqual([icon])
  })

  it('hides a decorative logo from assistive technology', () => {
    const root = mount(PynLogo, { props: { decorative: true } }).get('span')
    expect(root.attributes('aria-hidden')).toBe('true')
    expect(root.attributes('role')).toBeUndefined()
    expect(root.attributes('aria-label')).toBeUndefined()
  })
})

describe('logo in the layout', () => {
  const bar = (slots = {}, props = {}) =>
    mount(PynTopBar, { props: { user: 'alice', theme: 'system', ...props }, slots })

  it('shows the compact mark and wordmark in a home link named PYN home', () => {
    const link = bar().get('[data-brand]')
    expect(link.attributes('aria-label')).toBe('PYN home')
    expect(link.attributes('href')).toBe('/')
    expect(link.get('img').attributes('src')).toBe(markSmall)
    expect(link.get('img').attributes('style')).toContain('height: 2rem')
    expect(link.get('[role], [aria-hidden]').attributes('aria-hidden')).toBe('true')
    expect(link.get('[data-wordmark]').text()).toBe('PYN')
  })

  it('keeps the home link name when the brand slot replaces the logo', () => {
    const link = bar({ brand: '<span data-custom>Acme</span>' }).get('[data-brand]')
    expect(link.find('img').exists()).toBe(false)
    expect(link.find('[data-custom]').text()).toBe('Acme')
    expect(link.attributes('aria-label')).toBe('PYN home')
  })

  it('puts the full decorative logo above the sign-in heading', () => {
    const w = mount(PynSignIn, { props: { registration: 'open' } })
    const logo = w.get('[data-logo]')
    expect(logo.element.nextElementSibling?.tagName).toBe('H1')
    expect(logo.findAll('img').map((i) => i.attributes('src'))).toEqual([
      horizontalLight,
      horizontalDark,
    ])
    expect(logo.get('img').attributes('style')).toContain('height: 40px')
    expect(logo.get('span').attributes('aria-hidden')).toBe('true')
  })

  it('takes a host logo through the sign-in logo slot', () => {
    const w = mount(PynSignIn, {
      props: { registration: 'open' },
      slots: { logo: '<span data-custom>Acme</span>' },
    })
    expect(w.get('[data-logo] [data-custom]').text()).toBe('Acme')
    expect(w.find('[data-logo] img').exists()).toBe(false)
  })
})

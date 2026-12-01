// Render tests for PynLogo.
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import icon from '../src/assets/logo/pyn-icon.svg'
import horizontalDark from '../src/assets/logo/pyn-logo-horizontal-dark.svg'
import horizontalLight from '../src/assets/logo/pyn-logo-horizontal-light.svg'
import stackedDark from '../src/assets/logo/pyn-logo-stacked-dark.svg'
import markSmall from '../src/assets/logo/pyn-mark-small.svg'
import mark from '../src/assets/logo/pyn-mark.svg'
import PynLogo from '../src/components/PynLogo.vue'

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

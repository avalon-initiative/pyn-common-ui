// The one-line footer for signed-in pages.
import { mount } from '@vue/test-utils'
import { readFileSync } from 'node:fs'
import { compileString } from 'sass'
import { describe, expect, it } from 'vitest'
import { PynSlimFooter } from '../src'

const css = (file: string) =>
  compileString(readFileSync(`src/styles/${file}`, 'utf8'), { loadPaths: ['src/styles'] }).css

const hrefs = (w: ReturnType<typeof mount>) => w.findAll('nav a').map((a) => a.attributes('href'))

describe('PynSlimFooter', () => {
  it('names Avalon Initiative and shows no link without an address', () => {
    const w = mount(PynSlimFooter)
    expect(w.element.tagName).toBe('FOOTER')
    expect(w.text()).toBe('© Avalon Initiative')
    expect(w.find('nav').exists()).toBe(false)
    expect(w.find('a').exists()).toBe(false)
    expect(w.find('button').exists()).toBe(false)
  })

  it('lists Documentation, Contact and then the host links in a labelled nav', () => {
    const w = mount(PynSlimFooter, {
      props: { docsHref: '/docs', contactHref: '/contact', links: [{ label: 'X', href: '/x' }] },
    })
    expect(w.get('nav').attributes('aria-label')).toBe('Footer')
    expect(w.findAll('nav li a').map((a) => a.text())).toEqual(['Documentation', 'Contact', 'X'])
    expect(hrefs(w)).toEqual(['/docs', '/contact', '/x'])
  })

  it('takes another copyright line, linked when given an address', () => {
    const w = mount(PynSlimFooter, { props: { copyright: '© Host', copyrightHref: '/org' } })
    expect(w.get('a[href="/org"]').text()).toBe('© Host')
    expect(mount(PynSlimFooter, { props: { copyright: '' } }).text()).toBe('')
  })

  it('shows the support button and reports it', async () => {
    const w = mount(PynSlimFooter, {
      props: { supportButton: {}, supportLink: { href: 'https://x.test' } },
    })
    expect(w.find('[data-support-link]').exists()).toBe(false)
    const b = w.get('button[data-support-button]')
    expect(b.text()).toBe('Support pyn')
    await b.trigger('click')
    expect(w.emitted('support')).toHaveLength(1)
  })

  it('shows the support link, and nothing once the host leaves both out', () => {
    const w = mount(PynSlimFooter, { props: { supportLink: { href: 'https://x.test' } } })
    expect(w.get('a[data-support-link]').attributes('rel')).toBe('noopener')
    expect(w.get('a[data-support-link]').text()).toContain('opens in a new tab')
    const hidden = mount(PynSlimFooter, { props: { supportLink: null, supportButton: null } })
    expect(hidden.text()).not.toContain('Support')
  })

  it('shows the version line only when given', () => {
    expect(mount(PynSlimFooter, { props: { versions: 'web v1' } }).text()).toContain('web v1')
  })

  it('wraps on narrow screens, with 44px touch targets', () => {
    const out = css('PynSlimFooter.module.scss')
    expect(out).toContain('flex-wrap: wrap')
    expect(out).toMatch(/pointer: coarse[\s\S]*--pyn-control-touch/)
  })

  it('keeps the shell from drawing a second border above it', () => {
    expect(mount(PynSlimFooter).attributes('data-slim-footer')).toBeDefined()
    expect(css('PynShell.module.scss')).toContain('[data-slim-footer]')
  })
})

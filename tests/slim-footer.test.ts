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

  it('shows no version line without a web version', () => {
    const w = mount(PynSlimFooter, { props: { serverVersion: '0.2.0' } })
    expect(w.text()).not.toContain('server')
    expect(w.attributes('data-mismatch')).toBeUndefined()
    expect(w.find('[role="status"]').exists()).toBe(false)
  })

  it('shows agreeing versions without a flag, with the revisions in the tooltip', () => {
    const w = mount(PynSlimFooter, {
      props: {
        webVersion: '0.1.2',
        serverVersion: 'v0.1.9',
        webRevision: 'abc',
        serverRevision: 'def',
      },
    })
    expect(w.text()).toContain('web v0.1.2·server v0.1.9')
    expect(w.attributes('title')).toBe('web abc · server def')
    expect(w.attributes('data-mismatch')).toBe('false')
    expect(w.find('[role="status"]').exists()).toBe(false)
  })

  it('flags a mismatch, and leaves an unknown server unflagged', async () => {
    const w = mount(PynSlimFooter, { props: { webVersion: '0.1.2', serverVersion: '0.2.0' } })
    expect(w.get('[role="status"]').text()).toBe('version mismatch')
    expect(w.attributes('data-mismatch')).toBe('true')
    expect(w.attributes('title')).toBeUndefined()
    await w.setProps({ serverVersion: undefined })
    expect(w.text()).toContain('server unknown')
    expect(w.find('[role="status"]').exists()).toBe(false)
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

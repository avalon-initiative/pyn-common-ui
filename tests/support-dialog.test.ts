import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import { PynSupportDialog, PynVersionFooter } from '../src/index'
import type { SupportOption } from '../src/index'
import { contrastRatio, hexColor, textOn } from '../src/utils/color'

const kofi: SupportOption = {
  label: 'Support us on Ko-fi',
  href: 'https://ko-fi.example/pyn',
  qrSrc: 'data:image/svg+xml,%3Csvg%2F%3E',
  color: '#72a4f2',
  icon: 'coffee',
}

const dialog = (props: Record<string, unknown> = {}) =>
  mount(PynSupportDialog, {
    props: { open: true, options: [kofi], ...props },
    attachTo: document.body,
  })

describe('PynSupportDialog', () => {
  it('renders the title, intro, QR code and a new-tab button', () => {
    const w = dialog({ intro: 'Thanks for helping.' })
    expect(w.get('h2').text()).toBe('Support pyn')
    expect(w.text()).toContain('Thanks for helping.')
    const img = w.get('img')
    expect(img.attributes('src')).toBe(kofi.qrSrc)
    expect(img.attributes('alt')).toBe('QR code for Support us on Ko-fi')
    const a = w.get('a')
    expect(a.attributes('href')).toBe(kofi.href)
    expect(a.attributes('target')).toBe('_blank')
    expect(a.attributes('rel')).toBe('noopener')
    expect(a.text()).toContain('Support us on Ko-fi')
    expect(a.text()).toContain('(opens in a new tab)')
    expect(a.find('svg').exists()).toBe(true)
    expect(a.attributes('style')).toContain('background: rgb(114, 164, 242)')
    expect(a.attributes('style')).toContain('color: rgb(0, 0, 0)')
    w.unmount()
  })

  it('takes a custom title and QR alt, and skips the QR code and icon when absent', () => {
    const w = dialog({
      title: 'Help out',
      options: [
        { label: 'Donate', href: 'http://x.test', qrSrc: '/qr.png', qrAlt: 'Donate code' },
        { label: 'Plain', href: 'https://y.test' },
      ],
    })
    expect(w.get('h2').text()).toBe('Help out')
    const items = w.findAll('[data-support-option]')
    expect(items).toHaveLength(2)
    expect(items[0].get('img').attributes('alt')).toBe('Donate code')
    expect(items[1].find('img').exists()).toBe(false)
    expect(items[1].find('svg').exists()).toBe(false)
    expect(items[1].get('a').attributes('style')).toBeUndefined()
    w.unmount()
  })

  it('shows only http(s) hrefs and ignores a colour that is not hex', () => {
    const w = dialog({
      options: [
        { label: 'Bad', href: 'javascript:alert(1)' },
        { label: 'Data', href: 'data:text/html,hi' },
        { label: 'Odd', href: 'HTTPS://ok.test', color: 'red;position:fixed' },
      ],
    })
    const links = w.findAll('a')
    expect(links.map((a) => a.text())).toEqual([expect.stringContaining('Odd')])
    expect(links[0].attributes('style')).toBeUndefined()
    w.unmount()
  })

  it('closes on Escape, the backdrop and the close button', async () => {
    const w = dialog()
    await w.get('[role="dialog"]').trigger('keydown', { key: 'Escape' })
    await w.get('[data-test="backdrop"]').trigger('click')
    await w.get('button[aria-label="Close"]').trigger('click')
    expect(w.emitted('close')).toHaveLength(3)
    w.unmount()
  })

  it('moves focus into the dialog, traps Tab and returns focus on close', async () => {
    const opener = document.createElement('button')
    document.body.append(opener)
    opener.focus()
    const w = dialog({ open: false })
    await w.setProps({ open: true })
    await nextTick()
    const panel = w.get('[role="dialog"]').element
    expect(document.activeElement).toBe(panel)
    const link = w.get('a').element as HTMLElement
    link.focus()
    await w.get('[role="dialog"]').trigger('keydown', { key: 'Tab' })
    expect(document.activeElement).toBe(w.get('button[aria-label="Close"]').element)
    await w.setProps({ open: false })
    await nextTick()
    expect(document.activeElement).toBe(opener)
    w.unmount()
    opener.remove()
  })
})

describe('support colours', () => {
  it('normalizes hex and picks a readable text colour', () => {
    expect(hexColor('#ABC')).toBe('#aabbcc')
    expect(hexColor('#72a4f2')).toBe('#72a4f2')
    expect(hexColor('blue')).toBeNull()
    expect(hexColor(undefined)).toBeNull()
    expect(textOn('#72a4f2')).toBe('#000000')
    expect(contrastRatio('#72a4f2', textOn('#72a4f2'))).toBeGreaterThanOrEqual(4.5)
    expect(textOn('#1f3a8a')).toBe('#ffffff')
    expect(textOn('#ffdd00')).toBe('#000000')
  })
})

describe('PynVersionFooter support button', () => {
  it('emits support and wins over the support link', async () => {
    const w = mount(PynVersionFooter, {
      props: {
        webVersion: '0.1.2',
        supportButton: {},
        supportLink: { href: 'https://example.org/support' },
      },
    })
    expect(w.find('[data-support-link]').exists()).toBe(false)
    const b = w.get('button[data-support-button]')
    expect(b.attributes('type')).toBe('button')
    expect(b.text()).toBe('Support pyn')
    expect(b.find('svg').exists()).toBe(true)
    await b.trigger('click')
    expect(w.emitted('support')).toHaveLength(1)
  })

  it('takes a custom label and falls back to the link when null', () => {
    const custom = mount(PynVersionFooter, {
      props: { webVersion: '0.1.2', supportButton: { label: 'Tip jar' } },
    })
    expect(custom.get('[data-support-button]').text()).toBe('Tip jar')
    const link = mount(PynVersionFooter, {
      props: { webVersion: '0.1.2', supportButton: null, supportLink: { href: 'https://x.test' } },
    })
    expect(link.find('[data-support-button]').exists()).toBe(false)
    expect(link.find('[data-support-link]').exists()).toBe(true)
  })
})

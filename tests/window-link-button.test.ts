// Link buttons, the window frame, and PynTree from plain demo rows.
import { mount } from '@vue/test-utils'
import { readFileSync } from 'node:fs'
import { compileString } from 'sass'
import { describe, expect, it } from 'vitest'
import { PynButton, PynTree, PynWindow } from '../src'
import { pictureEntries, pictureNow, pictureTabs } from '../src/stories/product-picture-data'

const css = (file: string) =>
  compileString(readFileSync(`src/styles/${file}`, 'utf8'), { loadPaths: ['src/styles'] }).css

describe('PynButton as a link', () => {
  it('renders an anchor with link semantics', () => {
    const w = mount(PynButton, { props: { label: 'Sign up', href: '/signup' } })
    expect(w.element.tagName).toBe('A')
    expect(w.attributes('href')).toBe('/signup')
    expect(w.attributes('role')).toBeUndefined()
    expect(w.attributes('type')).toBeUndefined()
    expect(w.text()).toBe('Sign up')
    expect(w.classes().join(' ')).toContain('primary')
  })

  it('passes link attributes through', () => {
    const w = mount(PynButton, {
      props: { label: 'Docs', href: 'https://example.com' },
      attrs: { target: '_blank', rel: 'noopener' },
    })
    expect(w.attributes('target')).toBe('_blank')
    expect(w.attributes('rel')).toBe('noopener')
  })

  it('takes the large size and block width on links and buttons', () => {
    const link = mount(PynButton, {
      props: { label: 'a', href: '#', size: 'lg', block: true, variant: 'secondary' },
    })
    const button = mount(PynButton, { props: { label: 'a', size: 'lg', block: true } })
    for (const w of [link, button]) {
      expect(w.classes().join(' ')).toMatch(/lg/)
      expect(w.classes().join(' ')).toMatch(/block/)
    }
    expect(
      mount(PynButton, { props: { label: 'a' } })
        .classes()
        .join(' '),
    ).not.toMatch(/lg|block/)
  })

  it('renders a disabled button when a link is disabled', () => {
    const w = mount(PynButton, { props: { label: 'a', href: '#', disabled: true } })
    expect(w.element.tagName).toBe('BUTTON')
    expect(w.attributes('disabled')).toBeDefined()
    expect(w.attributes('href')).toBeUndefined()
  })

  it('styles links like buttons, with a focus ring and a touch target at the large size', () => {
    const styles = css('PynButton.module.scss')
    expect(styles).toMatch(/\.pynButton \{[^}]*text-decoration: none/)
    expect(styles).toMatch(/\.pynButton:focus-visible \{[^}]*outline: 2px solid/)
    expect(styles).toMatch(/\.lg \{[^}]*min-height: var\(--pyn-control-lg\)/)
    expect(styles).toMatch(
      /@media \(pointer: coarse\) \{\s*\.lg \{\s*min-height: var\(--pyn-control-touch\)/,
    )
  })
})

describe('PynWindow', () => {
  it('frames content under a header with the title and actions', () => {
    const w = mount(PynWindow, {
      props: { heading: 'bob' },
      slots: { default: '<p id="body">Body</p>', actions: '<button type="button">Act</button>' },
    })
    expect(w.text()).toContain('bob')
    expect(w.find('button').text()).toBe('Act')
    expect(w.find('#body').exists()).toBe(true)
    expect(w.find('nav').exists()).toBe(false)
  })

  it('lets the title slot replace the heading', () => {
    const w = mount(PynWindow, {
      props: { heading: 'plain' },
      slots: { title: '<strong>rich</strong>' },
    })
    expect(w.find('strong').text()).toBe('rich')
    expect(w.text()).not.toContain('plain')
  })

  it('leaves the header out when there is no title or action', () => {
    const w = mount(PynWindow, { slots: { default: '<p>Body</p>' } })
    expect(w.element.children).toHaveLength(1)
  })

  it('shows a labelled tab strip when given tabs', () => {
    const w = mount(PynWindow, {
      props: { heading: 'acme / skyrunner', tabs: pictureTabs, tabsLabel: 'Repository' },
    })
    const nav = w.find('nav')
    expect(nav.attributes('aria-label')).toBe('Repository')
    expect(nav.find('a[aria-current="page"]').text()).toContain('Code')
  })

  it('is raised, and a lone framed child drops its own frame', () => {
    const styles = css('PynWindow.module.scss')
    expect(styles).toMatch(/\.window \{[^}]*box-shadow: var\(--pyn-shadow-floating\)/)
    expect(styles).toMatch(/\.body > :only-child \{[^}]*border: 0/)
  })

  it('falls inert through to its root for illustrations', () => {
    const w = mount(PynWindow, { attrs: { inert: '' } })
    expect(w.attributes('inert')).toBeDefined()
  })
})

describe('PynTree from demo rows', () => {
  it('renders hand-written rows with modes, times and locks', () => {
    const w = mount(PynTree, {
      props: { entries: pictureEntries, owner: 'acme', name: 'skyrunner', now: pictureNow },
    })
    const rows = w.findAll('tbody tr')
    expect(rows).toHaveLength(pictureEntries.length)
    expect(rows.map((r) => r.attributes('data-kind'))).toEqual([
      'folder',
      'folder',
      'folder',
      'file',
      'file',
      'file',
    ])
    expect(w.find('[data-holder="locked"][aria-label="3 files locked inside"]').exists()).toBe(
      false,
    )
    expect(w.find('[aria-label="Locked by alice, 5h 0m left"]').exists()).toBe(true)
    expect(w.find('a[href="/acme/skyrunner/tree/Content"]').exists()).toBe(true)
  })
})

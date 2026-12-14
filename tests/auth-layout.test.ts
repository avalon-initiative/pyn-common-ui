// Render tests for PynAuthLayout and its pictures.
import { flushPromises, mount } from '@vue/test-utils'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import PynAuthLayout from '../src/components/PynAuthLayout.vue'
import PynSignIn from '../src/components/PynSignIn.vue'
import { AUTH_PICTURES, pickPicture } from '../src/state/auth-layout.state'
import en from '../src/locales/en.json'
import type { AuthPicture, AuthPictureInline } from '../src/types/auth-layout.types'

const SVG = '<svg viewBox="0 0 10 10"><path d="M0 0h1v1z"></path></svg>'
const mk = (id: string, load = vi.fn(async () => SVG)): AuthPictureInline => ({ id, load })
const art = (w: ReturnType<typeof mount>) => w.get('[aria-hidden="true"]')
const settle = async () => {
  await new Promise((r) => setTimeout(r, 5))
  await flushPromises()
}

afterEach(() => vi.restoreAllMocks())

describe('picking', () => {
  const pics = [mk('a'), mk('b'), mk('c')]
  it('takes the fixed id, none, or an unknown id as no picture', () => {
    expect(pickPicture(pics, 'b')?.id).toBe('b')
    expect(pickPicture(pics, 'none')).toBeNull()
    expect(pickPicture(pics, 'zz')).toBeNull()
    expect(pickPicture([], undefined)).toBeNull()
  })
  it('chooses at random otherwise', () => {
    expect(pickPicture(pics, undefined, () => 0)?.id).toBe('a')
    expect(pickPicture(pics, undefined, () => 0.99)?.id).toBe('c')
  })
})

describe('added pictures', () => {
  const file: AuthPicture = { id: 'mine', src: '/a.png', srcDark: '/a-dark.png' }
  afterEach(() => delete document.documentElement.dataset.theme)

  it('shows an image element, only after the form, never as markup', async () => {
    const w = mount(PynAuthLayout, { props: { pictures: [file, mk('b')], picture: 'mine' } })
    expect(w.find('img').exists()).toBe(false)
    await settle()
    const img = w.get('[data-image]')
    expect(img.attributes('src')).toBe('/a.png')
    expect(img.attributes('alt')).toBe('')
    expect(img.element.closest('[aria-hidden="true"]')).not.toBeNull()
    expect(w.find('svg').exists()).toBe(false)
  })

  it('follows the theme and falls back to src without a dark one', async () => {
    document.documentElement.dataset.theme = 'dark'
    const w = mount(PynAuthLayout, { props: { pictures: [file], picture: 'mine' } })
    await settle()
    expect(w.get('[data-image]').attributes('src')).toBe('/a-dark.png')
    document.documentElement.dataset.theme = 'light'
    await settle()
    expect(w.get('[data-image]').attributes('src')).toBe('/a.png')
    const plain = mount(PynAuthLayout, {
      props: { pictures: [{ id: 'p', src: '/p.webp' }], picture: 'p' },
    })
    document.documentElement.dataset.theme = 'dark'
    await settle()
    expect(plain.get('[data-image]').attributes('src')).toBe('/p.webp')
  })

  it('leaves the plain side when the file cannot be loaded', async () => {
    const w = mount(PynAuthLayout, { props: { pictures: [file], picture: 'mine' } })
    await settle()
    await w.get('[data-image]').trigger('error')
    expect(w.find('[data-image]').exists()).toBe(false)
    expect(w.find('[data-line]').exists()).toBe(true)
  })

  it('mixes with the built-in list, which a host can extend', () => {
    expect(AUTH_PICTURES.length).toBe(5)
    const all = [...AUTH_PICTURES, file]
    expect(pickPicture(all, 'mine')).toBe(file)
    expect(pickPicture(all, undefined, () => 0.99)).toBe(file)
  })
})

describe('PynAuthLayout', () => {
  it('shows the line in a card, a caption slot instead, and no card for an empty line', () => {
    expect(en.authLayout.line).toBe('Work together, not over each other.')
    const mine = { props: { pictures: [mk('a')] } }
    expect(mount(PynAuthLayout, mine).get('[data-caption] [data-line]').text()).toBe(
      en.authLayout.line,
    )
    const slotted = mount(PynAuthLayout, { ...mine, slots: { caption: '<b data-own>Mine</b>' } })
    expect(slotted.get('[data-caption] [data-own]').text()).toBe('Mine')
    expect(slotted.find('[data-line]').exists()).toBe(false)
    expect(
      mount(PynAuthLayout, { props: { ...mine.props, line: '  ' } })
        .find('[data-caption]')
        .exists(),
    ).toBe(false)
  })

  it('shows the form at once and loads only the chosen picture afterwards', async () => {
    const a = mk('a'),
      b = mk('b')
    const w = mount(PynAuthLayout, {
      props: { pictures: [a, b], picture: 'b' },
      slots: { default: '<input data-form />' },
    })
    expect(w.find('[data-form]').exists()).toBe(true)
    expect(art(w).element.innerHTML).toBe('')
    await settle()
    expect(a.load).not.toHaveBeenCalled()
    expect(b.load).toHaveBeenCalledTimes(1)
    expect(art(w).element.innerHTML).toBe(SVG)
    expect(w.attributes('data-picture')).toBe('b')
  })

  it('hides the picture from screen readers and keeps the line as text', async () => {
    const w = mount(PynAuthLayout, { props: { pictures: [mk('a')] } })
    await settle()
    expect(art(w).attributes('aria-hidden')).toBe('true')
    expect(w.get('[data-line]').text()).toBe(en.authLayout.line)
    expect(w.get('[data-line]').element.closest('[aria-hidden]')).toBeNull()
  })

  it('picks again each time it opens', async () => {
    const pics = [mk('a'), mk('b')]
    vi.spyOn(Math, 'random').mockReturnValueOnce(0).mockReturnValueOnce(0.9)
    const first = mount(PynAuthLayout, { props: { pictures: pics } })
    const second = mount(PynAuthLayout, { props: { pictures: pics } })
    await settle()
    expect([first.attributes('data-picture'), second.attributes('data-picture')]).toEqual([
      'a',
      'b',
    ])
  })

  it('shows the plain side without a picture and when loading fails', async () => {
    const none = mount(PynAuthLayout, { props: { picture: 'none' } })
    await settle()
    expect(none.attributes('data-picture')).toBe('none')
    expect(art(none).element.innerHTML).toBe('')
    const failing = mount(PynAuthLayout, {
      props: {
        pictures: [
          mk(
            'a',
            vi.fn(async () => Promise.reject(new Error('x'))),
          ),
        ],
      },
    })
    await settle()
    expect(art(failing).element.innerHTML).toBe('')
    expect(failing.find('[data-line]').exists()).toBe(true)
  })

  it('takes every text from props with the English defaults kept together', () => {
    const w = mount(PynAuthLayout, {
      props: {
        picture: 'none',
        name: 'Acme',
        line: 'Ma ligne',
        version: '1.2.3',
        links: [{ label: 'Docs', href: '/docs' }],
        texts: { version: 'Édition {version}', poweredBy: 'Propulsé par PYN', linksLabel: 'Liens' },
      },
    })
    expect(w.get('[data-line]').text()).toBe('Ma ligne')
    expect(w.get('[data-name]').text()).toBe('Acme')
    expect(w.get('[data-version]').text()).toBe('Édition 1.2.3')
    expect(w.get('[data-foot]').text()).toContain('Propulsé par PYN')
    expect(w.get('ul').attributes('aria-label')).toBe('Liens')
    expect(w.get('a').attributes('href')).toBe('/docs')
    const plain = mount(PynAuthLayout, { props: { picture: 'none' } })
    expect(plain.get('[data-brand]').text()).toBe('PYN')
    expect(plain.find('[data-version]').exists()).toBe(false)
    expect(plain.find('ul').exists()).toBe(false)
  })

  it('lets the foot slot replace the default foot', () => {
    const w = mount(PynAuthLayout, {
      props: { picture: 'none' },
      slots: { foot: '<p data-own>own</p>' },
    })
    expect(w.find('[data-own]').exists()).toBe(true)
    expect(w.find('[data-foot]').exists()).toBe(false)
  })

  it('wraps PynSignIn without changing it', () => {
    const inner = mount({
      components: { PynAuthLayout, PynSignIn },
      template: '<PynAuthLayout picture="none"><PynSignIn registration="open" /></PynAuthLayout>',
    })
    expect(inner.find('form').exists()).toBe(true)
    expect(inner.get('h1').text()).toBe('Sign in')
  })
})

describe('the pictures', () => {
  const dir = join(import.meta.dirname, '../src/assets/signin')
  const files = readdirSync(dir).filter((f) => f.endsWith('.svg'))
  it('lists every picture file', () => {
    expect(files.map((f) => f.replace('.svg', '')).sort()).toEqual(
      AUTH_PICTURES.map((p) => p.id).sort(),
    )
  })
  it.each(files)('%s is small, self contained, text free and the same shape', (f) => {
    const svg = readFileSync(join(dir, f), 'utf8')
    expect(Buffer.byteLength(svg)).toBeLessThan(60 * 1024)
    expect(svg).toContain('viewBox="0 0 1600 1000"')
    expect(svg).toContain('aria-hidden="true"')
    expect(svg).not.toMatch(/<(text|image|script|foreignObject|a)\b/)
    expect(svg).not.toMatch(/(href|src)=|url\((?!#)|@import/)
    expect(svg.replace(/xmlns="[^"]*"/, '')).not.toContain('http')
  })
  it('loads each one on demand', async () => {
    for (const p of AUTH_PICTURES) expect(await p.load()).toContain('<svg')
  })
})

// The library's message files: defaults, overrides, a second language, and switching while open.
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import PynAuthLayout from '../src/components/PynAuthLayout.vue'
import PynSignIn from '../src/components/PynSignIn.vue'
import en from '../src/locales/en.json'
import { addPynMessages, followPynLocale, setPynLocale, useT } from '../src/state/i18n.state'
import { SPANISH_SAMPLE } from '../src/stories/locale-data'

const noise = () => [
  vi.spyOn(console, 'warn').mockImplementation(() => {}),
  vi.spyOn(console, 'error').mockImplementation(() => {}),
  vi.spyOn(console, 'info').mockImplementation(() => {}),
]

beforeEach(() => {
  setPynLocale('en')
})
afterEach(() => {
  addPynMessages('en', en)
  vi.restoreAllMocks()
})

describe('defaults', () => {
  it('shows today’s English without any setup and without a warning', () => {
    const spies = noise()
    const w = mount(PynSignIn, { props: { registration: 'open', passkeys: true } })
    expect(w.get('h1').text()).toBe('Sign in')
    expect(w.text()).toContain('User name')
    expect(w.text()).toContain('Sign in with a passkey')
    expect(w.text()).toContain('Create an account')
    for (const spy of spies) expect(spy).not.toHaveBeenCalled()
  })

  it('fills a placeholder', () => {
    const w = mount(PynSignIn, {
      props: { registration: 'open', initialView: 'register', nameCanonical: 'ada' },
    })
    expect(w.get('[data-canonical]').text()).toBe('Will be created as: ada')
    const layout = mount(PynAuthLayout, { props: { version: '1.2.3', pictures: [] } })
    expect(layout.get('[data-version]').text()).toBe('Version 1.2.3')
  })

  it('keeps a text set by a prop above the message', () => {
    const w = mount(PynSignIn, {
      props: {
        registration: 'open',
        initialView: 'register',
        emailVerification: false,
        noEmailNote: 'Mine',
      },
    })
    expect(w.get('[data-no-email]').text()).toBe('Mine')
    const layout = mount(PynAuthLayout, {
      props: { pictures: [], version: '2', texts: { version: 'v{version}', line: 'Own line' } },
    })
    expect(layout.get('[data-version]').text()).toBe('v2')
    expect(layout.get('[data-line]').text()).toBe('Own line')
  })
})

describe('overriding and adding', () => {
  it('replaces a single text and leaves the others', () => {
    addPynMessages('en', { signIn: { title: { signIn: 'Log in' } } })
    const w = mount(PynSignIn, { props: { registration: 'open' } })
    expect(w.get('h1').text()).toBe('Log in')
    expect(w.text()).toContain('Password')
  })

  it('shows a second language and falls back to English for a missing text', () => {
    const spies = noise()
    addPynMessages('es', SPANISH_SAMPLE)
    setPynLocale('es')
    const w = mount(PynSignIn, {
      props: { registration: 'open', emailVerification: false, initialView: 'register' },
    })
    expect(w.get('h1').text()).toBe('Crear una cuenta')
    expect(w.text()).toContain('Nombre de usuario')
    expect(w.get('[data-email-hint]').text()).toBe(en.signIn.email.hint)
    for (const spy of spies) expect(spy).not.toHaveBeenCalled()
  })

  it('switches while the page is open, also by following an app locale', async () => {
    addPynMessages('es', SPANISH_SAMPLE)
    const w = mount(PynSignIn, { props: { registration: 'open' } })
    expect(w.get('h1').text()).toBe('Sign in')
    const app = { value: 'en' }
    const stop = followPynLocale(() => app.value)
    setPynLocale('es')
    await nextTick()
    expect(w.get('h1').text()).toBe('Iniciar sesión')
    setPynLocale('en')
    await nextTick()
    expect(w.get('h1').text()).toBe('Sign in')
    stop()
  })
})

describe('plurals and dates', () => {
  it('picks the plural form from a count and formats a date in the language', () => {
    addPynMessages('en', {
      demo: { files: 'no files | one file | {count} files', on: 'Saved on {when}' },
    } as never)
    const { d } = useT()
    const tr = useT().t as (key: string, ...args: unknown[]) => string
    const files = (n: number) => tr('demo.files', n)
    expect([files(0), files(1), files(5)]).toEqual(['no files', 'one file', '5 files'])
    const day = new Date('2026-03-04T12:00:00Z')
    expect(tr('demo.on', { when: d(day, { dateStyle: 'medium' }) })).toBe('Saved on Mar 4, 2026')
    setPynLocale('es')
    expect(d(day, { dateStyle: 'medium' })).toBe('4 mar 2026')
  })
})

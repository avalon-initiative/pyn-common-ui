// The library's message files: defaults, overrides, a second language, and switching while open.
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import PynAuthLayout from '../src/components/PynAuthLayout.vue'
import PynSignIn from '../src/components/PynSignIn.vue'
import en from '../src/locales/en.json'
import PynAccountPendingDeletion from '../src/components/PynAccountPendingDeletion.vue'
import { signInErrorMessage } from '../src/state/account.state'
import { addPynMessages, setPynPluralRule, useT } from '../src/state/i18n.state'
import { followPynLocale, setPynLocale } from '../src/state/locale.state'
import { formatDate, formatDateTime } from '../src/utils/datetime'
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
    expect(w.get('h1').text()).toBe('Sign In')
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
    addPynMessages('en', { signIn: { heading: { signIn: 'Log in' } } })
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
    expect(w.get('h1').text()).toBe('Sign In')
    const app = { value: 'en' }
    const stop = followPynLocale(() => app.value)
    setPynLocale('es')
    await nextTick()
    expect(w.get('h1').text()).toBe('Iniciar sesión')
    setPynLocale('en')
    await nextTick()
    expect(w.get('h1').text()).toBe('Sign In')
    stop()
  })
})

describe('plurals and dates', () => {
  it('picks the plural form from a count', () => {
    addPynMessages('en', { demo: { files: 'no files | one file | {count} files' } } as never)
    const tr = useT().t as (key: string, ...args: unknown[]) => string
    expect([0, 1, 5].map((n) => tr('demo.files', n))).toEqual(['no files', 'one file', '5 files'])
  })

  it('takes a plural rule for a language with more than two forms', () => {
    addPynMessages('ru', { demo: { files: '{n} файл | {n} файла | {n} файлов' } } as never)
    setPynPluralRule('ru', (choice) => {
      const mod10 = choice % 10
      const mod100 = choice % 100
      if (mod10 === 1 && mod100 !== 11) return 0
      return mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14) ? 1 : 2
    })
    setPynLocale('ru')
    const tr = useT().t as (key: string, ...args: unknown[]) => string
    expect([1, 3, 5, 21].map((n) => tr('demo.files', { n }, n))).toEqual([
      '1 файл',
      '3 файла',
      '5 файлов',
      '21 файл',
    ])
  })

  it('keeps today’s English dates and follows the language', () => {
    expect(formatDate('2026-06-09T14:05:00Z')).toBe('Jun 09 2026')
    expect(formatDateTime('2026-06-09T14:05:00Z')).toBe('Jun 09 2026 14:05')
    setPynLocale('es')
    expect(formatDate('2026-06-09T14:05:00Z')).toBe('09 jun 2026')
    expect(formatDateTime('2026-06-09T14:05:00Z')).toBe('09 jun 2026, 14:05')
  })
})

describe('a text with a marked part', () => {
  const props = { deadline: '2026-12-01T10:00:00Z', user: 'alice' }

  it('keeps the sentence whole around the name in bold', () => {
    const w = mount(PynAccountPendingDeletion, { props })
    expect(w.get('strong').text()).toBe('alice')
    expect(w.get('p').text()).toBe(
      'Account alice. It is deleted on Dec 01 2026 10:00. Restore it before then to keep it.',
    )
  })

  it('moves the name with the sentence in another language', () => {
    addPynMessages('es', {
      accountPendingDeletion: {
        account: 'La cuenta {user} existe.',
        deadline: 'Se borra el {date}.',
      },
    })
    setPynLocale('es')
    const w = mount(PynAccountPendingDeletion, { props })
    expect(w.get('p').text()).toBe('La cuenta alice existe. Se borra el 01 dic 2026, 10:00.')
    expect(w.get('strong').text()).toBe('alice')
  })
})

describe('texts made in functions', () => {
  it('uses the library’s own translate when none is given, and a given one when there is', () => {
    expect(signInErrorMessage('account_disabled')).toBe(en.signIn.errors.accountDisabled)
    expect(signInErrorMessage('account_disabled', (key) => key)).toBe(
      'signIn.errors.accountDisabled',
    )
  })
})

describe('creating the instance', () => {
  it('waits for the first text', async () => {
    vi.resetModules()
    const createI18n = vi.fn(() => ({
      global: { t: () => 'x', locale: { value: 'en' }, mergeLocaleMessage: () => {} },
    }))
    vi.doMock('vue-i18n', () => ({ createI18n }))
    const state = await import('../src/state/i18n.state')
    expect(createI18n).not.toHaveBeenCalled()
    expect(state.translate('signIn.title.signIn')).toBe('x')
    state.translate('signIn.title.signIn')
    expect(createI18n).toHaveBeenCalledTimes(1)
    vi.doUnmock('vue-i18n')
    vi.resetModules()
  })
})

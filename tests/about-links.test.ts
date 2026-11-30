import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import {
  PynRepoAbout,
  PynRepoAboutDialog,
  PynRepoLanding,
  checkLinks,
  linkNameError,
  linkUrlError,
} from '../src'

const mounted: ReturnType<typeof mount>[] = []
const make = ((c: object, o: object) => {
  const w = mount(c as never, { attachTo: document.body, ...o })
  mounted.push(w)
  return w
}) as typeof mount
afterEach(() => {
  mounted.splice(0).forEach((w) => w.unmount())
  document.body.innerHTML = ''
})

describe('link validation', () => {
  it('checks names like the server', () => {
    expect(linkNameError(' Docs ')).toBeNull()
    expect(linkNameError('   ')).toBe('Enter a name.')
    expect(linkNameError('x'.repeat(40))).toBeNull()
    expect(linkNameError('x'.repeat(41))).toMatch(/40 characters/)
    expect(linkNameError('é'.repeat(40))).toBeNull()
    expect(linkNameError('a\tb')).toMatch(/control/)
    expect(linkNameError('a\u0085b')).toMatch(/control/)
  })

  it('checks URLs like the server', () => {
    expect(linkUrlError(' https://example.com/docs ')).toBeNull()
    expect(linkUrlError('http://example.com')).toBeNull()
    expect(linkUrlError('')).toBe('Enter a URL.')
    expect(linkUrlError('ftp://example.com')).toMatch(/http/)
    expect(linkUrlError('example.com')).toMatch(/http/)
    expect(linkUrlError('https://user:pw@example.com')).toMatch(/user name/)
    expect(linkUrlError('https://user@example.com')).toMatch(/user name/)
    expect(linkUrlError('https://example.com/a b')).toMatch(/spaces/)
    expect(linkUrlError('https://example.com/\\')).toMatch(/backslashes/)
    expect(linkUrlError('https://exämple.com')).toMatch(/ASCII/)
    const base = 'https://example.com/'
    expect(linkUrlError(base + 'x'.repeat(200 - base.length))).toBeNull()
    expect(linkUrlError(base + 'x'.repeat(201 - base.length))).toMatch(/200 bytes/)
  })

  it('drops entries blank in both fields and flags ones blank in one', () => {
    const ok = checkLinks([
      { name: ' Docs ', url: ' https://example.com ' },
      { name: ' ', url: '' },
    ])
    expect(ok).toEqual({
      links: [{ name: 'Docs', url: 'https://example.com' }],
      errors: [{}, {}],
      error: undefined,
      ok: true,
    })
    const half = checkLinks([
      { name: 'Docs', url: '' },
      { name: '', url: 'https://example.com' },
    ])
    expect(half.ok).toBe(false)
    expect(half.errors).toEqual([{ url: 'Enter a URL.' }, { name: 'Enter a name.' }])
    const many = checkLinks(
      ['a', 'b', 'c'].map((name) => ({ name, url: `https://${name}.example` })),
    )
    expect(many.ok).toBe(false)
    expect(many.error).toMatch(/2 links/)
  })
})

describe('PynRepoAbout links and edit', () => {
  it('shows each link as "Name: link" and skips blank ones', () => {
    const w = make(PynRepoAbout, {
      props: {
        links: [
          { name: 'Docs', url: 'https://docs.example.com/' },
          { name: '', url: '' },
          { name: 'Site', url: 'https://example.com' },
        ],
      },
    })
    const links = w.findAll('[data-about-link]')
    expect(links.map((l) => l.text())).toEqual(['Docs: docs.example.com', 'Site: example.com'])
    expect(links[0].find('a').attributes('href')).toBe('https://docs.example.com/')
  })

  it('shows the pencil only with canEdit and emits edit', async () => {
    expect(make(PynRepoAbout, { props: {} }).find('[data-about-edit]').exists()).toBe(false)
    const w = make(PynRepoAbout, { props: { canEdit: true } })
    const pencil = w.find('[data-about-edit]')
    expect(pencil.attributes('aria-label')).toBe('Edit repository details')
    await pencil.trigger('click')
    expect(w.emitted('edit')).toHaveLength(1)
    expect(document.activeElement).toBe(pencil.element)
  })
})

describe('PynRepoAboutDialog', () => {
  const props = {
    open: true,
    description: 'A game',
    topics: ['unreal'],
    links: [{ name: 'Site', url: 'https://example.com' }],
  }

  it('saves the trimmed description, topics and links, dropping blank entries', async () => {
    const w = make(PynRepoAboutDialog, { props })
    await flushPromises()
    const field = (sel: string, i = 0) => w.findAll(`${sel} input`)[i] as ReturnType<typeof w.find>
    await w.find('[data-about-description] input').setValue('  An action game ')
    await field('[data-link-field=name]', 1).setValue(' Docs ')
    await field('[data-link-field=url]', 1).setValue('https://docs.example.com')
    await field('[data-link-field=name]', 0).setValue('')
    await field('[data-link-field=url]', 0).setValue(' ')
    await w.find('form').trigger('submit')
    expect(w.emitted('save')![0][0]).toEqual({
      description: 'An action game',
      topics: ['unreal'],
      links: [{ name: 'Docs', url: 'https://docs.example.com' }],
    })
  })

  it('refuses a half-filled link and focuses it', async () => {
    const w = make(PynRepoAboutDialog, { props: { ...props, links: [] } })
    await flushPromises()
    await w.find('[data-link-field=url] input').setValue('https://example.com')
    await w.find('form').trigger('submit')
    expect(w.emitted('save')).toBeUndefined()
    expect(w.find('[data-link-field=name]').text()).toContain('Enter a name.')
    expect(document.activeElement).toBe(w.find('[data-link-field=name] input').element)
  })

  it('cancels from the button and Escape, but not while busy', async () => {
    const w = make(PynRepoAboutDialog, { props })
    await flushPromises()
    const cancel = w.findAll('footer button')[0]
    await cancel.trigger('click')
    await w.find('[role=dialog]').trigger('keydown', { key: 'Escape' })
    expect(w.emitted('cancel')).toHaveLength(2)
    await w.setProps({ busy: true })
    expect(cancel.attributes('disabled')).toBeDefined()
    expect(w.find('[data-about-save]').text()).toBe('Saving…')
    expect((w.find('[data-about-description] input').element as HTMLInputElement).disabled).toBe(
      true,
    )
    await w.find('[role=dialog]').trigger('keydown', { key: 'Escape' })
    expect(w.emitted('cancel')).toHaveLength(2)
  })

  it('shows the error as an alert', async () => {
    const w = make(PynRepoAboutDialog, { props: { ...props, error: 'invalid link url' } })
    await flushPromises()
    expect(w.find('form [role=alert]').text()).toBe('invalid link url')
  })

  it('resets the fields from the props when reopened', async () => {
    const w = make(PynRepoAboutDialog, { props })
    await flushPromises()
    await w.find('[data-about-description] input').setValue('changed')
    await w.setProps({ open: false })
    await w.setProps({ open: true })
    await flushPromises()
    expect((w.find('[data-about-description] input').element as HTMLInputElement).value).toBe(
      'A game',
    )
  })
})

describe('PynRepoLanding About editing', () => {
  const repo = {
    id: 'r1',
    owner_id: 'u1',
    owner: 'a',
    name: 'b',
    visibility: 'private' as const,
    lease_hours: 8,
    created_at: '2026-10-01T00:00:00Z',
  }
  const summary = {
    default_branch: 'main',
    files: 0,
    exclusive_files: 0,
    shared_files: 0,
    locks: [],
    activity: [],
  }

  it('opens one dialog from the pencil, traps focus and returns it on cancel', async () => {
    const w = make(PynRepoLanding, {
      props: {
        repo,
        path: '',
        summary,
        about: { description: 'Hi', canEdit: true },
        'onUpdate:aboutEditing': (v: boolean) => w.setProps({ aboutEditing: v }),
      },
    })
    const pencil = w.findAll('[data-about-edit]')[1]
    await pencil.trigger('click')
    await flushPromises()
    const dialogs = document.querySelectorAll('[role=dialog]')
    expect(dialogs).toHaveLength(1)
    expect(dialogs[0].contains(document.activeElement)).toBe(true)
    const buttons = [...dialogs[0].querySelectorAll<HTMLButtonElement>('button:not(:disabled)')]
    buttons.at(-1)!.focus()
    buttons.at(-1)!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }))
    expect(dialogs[0].contains(document.activeElement)).toBe(true)
    ;(dialogs[0].querySelector('footer button') as HTMLButtonElement).click()
    await flushPromises()
    expect(w.emitted('aboutCancel')).toHaveLength(1)
    expect(document.querySelector('[role=dialog]')).toBeNull()
    expect(document.activeElement).toBe(pencil.element)
  })

  it('forwards save and hides the dialog without canEdit', async () => {
    const w = make(PynRepoLanding, {
      props: { repo, path: '', summary, about: { canEdit: true }, aboutEditing: true },
    })
    await flushPromises()
    document.querySelector<HTMLFormElement>('[role=dialog] form')!.requestSubmit()
    await flushPromises()
    expect(w.emitted('aboutSave')![0][0]).toEqual({ description: '', topics: [], links: [] })
    await w.setProps({ about: {} })
    expect(document.querySelector('[role=dialog]')).toBeNull()
  })
})

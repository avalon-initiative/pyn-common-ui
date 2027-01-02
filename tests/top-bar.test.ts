import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { PynShell, PynTopBar, countText, ownerItems } from '../src'
import { owners } from '../src/stories/dashboard-data'

const base = { user: 'alice', theme: 'system' as const, owners }
const tick = () => new Promise((r) => setTimeout(r))
const mounted: ReturnType<typeof mount>[] = []
const make = (props: Record<string, unknown> = {}) => {
  const w = mount(PynTopBar, { props: { ...base, ...props }, attachTo: document.body })
  mounted.push(w)
  return w
}
afterEach(() => mounted.splice(0).forEach((w) => w.unmount()))

const trigger = (w: ReturnType<typeof mount>, label: string) =>
  w.find(`button[aria-label^="${label}"]`)
const key = (el: Element | null | undefined, k: string) =>
  (el as HTMLElement).dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }))

describe('top bar counts', () => {
  it('caps the display at 99+ and hides zero', () => {
    expect(countText(0)).toBe('')
    expect(countText(undefined)).toBe('')
    expect(countText(7)).toBe('7')
    expect(countText(100)).toBe('99+')
  })

  it('shows the locks pill with hidden text, and hides it at zero', () => {
    expect(make({ locksHeld: 0 }).find('[data-locks]').exists()).toBe(false)
    const w = make({ locksHeld: 150 })
    const pill = w.find('[data-locks]')
    expect(pill.attributes('href')).toBe('/_/locks')
    expect(pill.text()).toContain('99+')
    expect(pill.text()).toContain('150 locks held')
    expect(make({ locksHeld: 1 }).find('[data-locks]').text()).toContain('1 lock held')
  })

  it('marks locks that expire soon in text, not only colour', () => {
    const w = make({ locksHeld: 2, locksExpiring: true })
    expect(w.find('[data-locks]').text()).toContain('one expires soon')
    expect(w.find('[data-locks]').attributes('data-expiring')).toBeDefined()
  })

  it('keeps the bell at zero and counts notifications in hidden text', () => {
    const none = make({ notifications: 0 })
    expect(none.find('[data-bell]').exists()).toBe(true)
    expect(none.find('[data-badge]').exists()).toBe(false)
    expect(none.find('[data-bell]').attributes('aria-label')).toBe('Notifications')
    const w = make({ notifications: 2 })
    expect(w.find('[data-badge]').text()).toBe('2')
    expect(w.find('[data-bell]').attributes('aria-label')).toBe('Notifications, 2 unread')
  })

  it('takes destinations from the hrefs prop', () => {
    const w = make({ locksHeld: 1, hrefs: { locks: '/me/locks', home: '/home' } })
    expect(w.find('[data-locks]').attributes('href')).toBe('/me/locks')
    expect(w.find('a[href="/home"]').attributes('aria-label')).toBe('PYN home')
  })
})

describe('top bar structure', () => {
  it('puts the skip link first and targets the shell main content', () => {
    const w = make()
    const first = w.find('a')
    expect(first.attributes('data-skip')).toBeDefined()
    expect(first.attributes('href')).toBe('#pyn-main')
    const shell = mount(PynShell, { slots: { top: '<div/>', default: 'x' } })
    expect(shell.find('main#pyn-main').exists()).toBe(true)
  })

  it('names every control', () => {
    const w = make({ locksHeld: 1, notifications: 1 })
    const controls = w.findAll('button, a, input')
    for (const c of controls) {
      const name = c.attributes('aria-label') ?? c.text()
      expect(name.trim(), c.html()).not.toBe('')
    }
  })

  it('shows the signed-in owner and the owner switcher entries', async () => {
    const w = make({ currentOwner: 'studio' })
    expect(w.find('[data-owner]').text()).toBe('studio')
    await trigger(w, 'Switch owner').trigger('click')
    const links = w.findAll('[role=menu] a[role=menuitem]')
    expect(links.map((l) => l.attributes('href'))).toEqual(['/alice', '/studio', '/modding-club'])
    expect(w.find('[aria-current="true"]').text()).toContain('studio')
    expect(w.text()).not.toContain('Create an organization')
  })

  it('links the owner name to its page and opens the switcher only from the arrow', async () => {
    const w = make({ currentOwner: 'studio', repo: 'castle' })
    const link = w.find('a[data-owner]')
    expect(link.attributes('href')).toBe('/studio')
    expect(link.text()).toBe('studio')
    expect(link.attributes('aria-haspopup')).toBeUndefined()
    await link.trigger('click')
    expect(w.find('[role=menu]').exists()).toBe(false)
    const arrow = trigger(w, 'Switch owner')
    expect(arrow.attributes('aria-label')).toBe('Switch owner, studio')
    expect(arrow.text()).toBe('')
    expect(arrow.element.contains(link.element)).toBe(false)
    await arrow.trigger('click')
    expect(w.find('[role=menu]').exists()).toBe(true)
  })

  it('takes the owner link from the owner entry, then the profile', () => {
    const href = (props: Record<string, unknown>) =>
      make(props).find('a[data-owner]').attributes('href')
    expect(href({})).toBe('/alice')
    expect(href({ hrefs: { profile: '/me' }, owners: [] })).toBe('/me')
    expect(href({ currentOwner: 'bob', hrefs: { profile: '/me' } })).toBe('/bob')
    expect(href({ owners: [{ name: 'alice', kind: 'user', href: '/u/alice' }] })).toBe('/u/alice')
  })

  it('leaves the arrow off narrow screens, where the drawer lists the owners', async () => {
    const w = make({ currentOwner: 'studio', repo: 'castle' })
    const hidden = (sel: string) =>
      w
        .find(sel)
        .classes()
        .some((c) => c.includes('wideOnly'))
    expect(hidden('[data-switcher]')).toBe(true)
    expect(hidden('a[data-owner]')).toBe(false)
    await trigger(w, 'Open navigation').trigger('click')
    const hrefs = w.findAll('nav[aria-label="Main"] a').map((a) => a.attributes('href'))
    expect(hrefs).toEqual(expect.arrayContaining(['/alice', '/studio', '/modding-club']))
  })

  it('builds owner items without organizations', () => {
    const items = ownerItems([{ name: 'alice', kind: 'user' }], 'alice')
    expect(items.some((i) => i.id === 'h-orgs')).toBe(false)
  })

  it('lists the create menu links', async () => {
    const w = make()
    await trigger(w, 'Create').trigger('click')
    expect(w.findAll('[role=menu] a').map((a) => a.attributes('href'))).toEqual([
      '/_/new',
      '/_/new-org',
    ])
  })

  it('lists profile, settings and sign out, and administration only for administrators', async () => {
    const w = make()
    await trigger(w, 'Account menu').trigger('click')
    expect(w.find('[role=menu]').text()).not.toContain('Server administration')
    expect(w.find('[role=menu] a[href="/alice"]').exists()).toBe(true)
    await w.setProps({ admin: true })
    expect(w.find('[role=menu] a[href="/_/admin"]').exists()).toBe(true)
  })

  it('emits sign out and theme from the account menu', async () => {
    const w = make()
    await trigger(w, 'Account menu').trigger('click')
    const items = w.findAll('[role=menu] button')
    await items.find((b) => b.text().includes('Dark'))!.trigger('click')
    expect(w.emitted('theme')?.[0]).toEqual(['dark'])
    await trigger(w, 'Account menu').trigger('click')
    await w
      .findAll('[role=menu] button')
      .find((b) => b.text().includes('Sign out'))!
      .trigger('click')
    expect(w.emitted('signOut')).toHaveLength(1)
  })

  it('offers brand, search and sign in when signed out', () => {
    const w = make({ signedOut: true, user: undefined })
    expect(w.find('[role=search]').exists()).toBe(true)
    expect(w.find('[data-sign-in]').exists()).toBe(true)
    expect(w.find('[data-owner]').exists()).toBe(false)
    expect(w.find('[data-locks]').exists()).toBe(false)
    expect(make({ signedOut: true, showSearch: false }).find('[role=search]').exists()).toBe(false)
  })
})

describe('top bar signed out with sign up and links', () => {
  const links = [
    { id: 'docs', label: 'Docs', href: '/docs' },
    { id: 'x', label: 'Discover', href: '/_/explore' },
  ]
  const signedOut = { signedOut: true, user: undefined, signUpHref: '/signup', extraLinks: links }

  it('keeps the Sign in button without signUpHref, and makes it a link with one', () => {
    const w = make({ signedOut: true, user: undefined })
    const explore = w.find('[data-explore]').classes()[0]!
    expect(w.find('[data-sign-up]').exists()).toBe(false)
    expect(w.find('[data-extra-link]').exists()).toBe(false)
    expect(w.find('[data-sign-in]').classes()).not.toContain(explore)
    expect(make(signedOut).find('[data-sign-in]').classes()).toContain(explore)
  })

  it('shows Sign up after Sign in, and extra links before Explore once each', () => {
    const w = make(signedOut)
    const html = w.html()
    expect(w.find('[data-sign-up]').attributes('href')).toBe('/signup')
    expect(w.find('[data-sign-up]').text()).toBe('Sign up')
    expect(html.indexOf('data-sign-in')).toBeLessThan(html.indexOf('data-sign-up'))
    const extra = w.findAll('[data-extra-link]')
    expect(extra.map((a) => a.attributes('href'))).toEqual(['/docs'])
    expect(html.indexOf('href="/docs"')).toBeLessThan(html.indexOf('data-explore'))
  })

  it('lists extra links after Explore, then Sign in and Sign up, in the drawer', async () => {
    const w = make(signedOut)
    await trigger(w, 'Open navigation').trigger('click')
    const hrefs = w.findAll('nav[aria-label="Main"] a').map((a) => a.attributes('href'))
    expect(hrefs).toEqual(['/', '/_/explore', '/docs', '/_/sign-in', '/signup'])
    expect(w.find('nav a[href="/signup"]').text()).toBe('Sign up')
  })

  it('leaves the signed-in bar unchanged', () => {
    const w = make({ signUpHref: '/signup', extraLinks: links })
    expect(w.find('[data-sign-up]').exists()).toBe(false)
    expect(w.find('[data-extra-link]').exists()).toBe(false)
  })
})

describe('top bar shortcuts and explore', () => {
  const pickItem = (w: ReturnType<typeof mount>, text: string) =>
    w
      .findAll('[role=menu] [role=menuitem]')
      .find((b) => b.text().includes(text))!
      .trigger('click')

  it('emits shortcuts from the account menu', async () => {
    const w = make()
    await trigger(w, 'Account menu').trigger('click')
    await pickItem(w, 'Keyboard shortcuts')
    expect(w.emitted('shortcuts')).toHaveLength(1)
  })

  it('emits shortcuts from the navigation drawer', async () => {
    const w = make()
    await trigger(w, 'Open navigation').trigger('click')
    await w
      .findAll('[role=dialog] button')
      .find((b) => b.text().includes('Keyboard shortcuts'))!
      .trigger('click')
    expect(w.emitted('shortcuts')).toHaveLength(1)
  })

  it('links Explore in the signed-out bar and narrow menu, with an override', async () => {
    const w = make({ signedOut: true, user: undefined })
    expect(w.find('[data-explore]').attributes('href')).toBe('/_/explore')
    await trigger(w, 'Open navigation').trigger('click')
    expect(w.find('nav a[href="/_/explore"]').text()).toBe('Explore')
    const o = make({ signedOut: true, user: undefined, hrefs: { explore: '/pub' } })
    expect(o.find('[data-explore]').attributes('href')).toBe('/pub')
  })

  it('shows Explore in the signed-in wide bar and narrow menu, once', async () => {
    const w = make({ extraLinks: [{ id: 'x', label: 'Discover', href: '/_/explore' }] })
    expect(w.find('[data-explore]').attributes('href')).toBe('/_/explore')
    await trigger(w, 'Open navigation').trigger('click')
    expect(w.findAll('nav a[href="/_/explore"]')).toHaveLength(1)
    expect(
      make({ hrefs: { explore: '/pub' } })
        .find('[data-explore]')
        .attributes('href'),
    ).toBe('/pub')
  })

  it('keeps other extra links beside Explore', async () => {
    const w = make({ extraLinks: [{ id: 'docs', label: 'Docs', href: '/docs' }] })
    await trigger(w, 'Open navigation').trigger('click')
    expect(w.find('nav a[href="/docs"]').exists()).toBe(true)
  })
})

describe('top bar menus follow the menu button pattern', () => {
  it('exposes haspopup and expanded', async () => {
    const w = make()
    const t = trigger(w, 'Create')
    expect(t.attributes('aria-haspopup')).toBe('menu')
    expect(t.attributes('aria-expanded')).toBe('false')
    await t.trigger('click')
    expect(t.attributes('aria-expanded')).toBe('true')
  })

  it('opens with ArrowDown, moves with arrows, Home and End, and wraps', async () => {
    const w = make({ admin: true })
    const t = trigger(w, 'Account menu')
    key(t.element, 'ArrowDown')
    await tick()
    const items = () => w.findAll('[role^=menuitem]').map((i) => i.element)
    expect(document.activeElement).toBe(items()[0])
    key(document.activeElement, 'ArrowDown')
    expect(document.activeElement).toBe(items()[1])
    key(document.activeElement, 'End')
    expect(document.activeElement).toBe(items().at(-1))
    key(document.activeElement, 'ArrowDown')
    expect(document.activeElement).toBe(items()[0])
    key(document.activeElement, 'ArrowUp')
    expect(document.activeElement).toBe(items().at(-1))
    key(document.activeElement, 'Home')
    expect(document.activeElement).toBe(items()[0])
  })

  it('opens on the last item with ArrowUp', async () => {
    const w = make()
    key(trigger(w, 'Create').element, 'ArrowUp')
    await tick()
    expect(document.activeElement).toBe(w.findAll('[role^=menuitem]').at(-1)!.element)
  })

  it('closes with Escape and returns focus to the button', async () => {
    const w = make()
    const t = trigger(w, 'Create')
    await t.trigger('click')
    await tick()
    key(document.activeElement, 'Escape')
    await tick()
    expect(w.find('[role=menu]').exists()).toBe(false)
    expect(document.activeElement).toBe(t.element)
  })

  it('closes on an outside click', async () => {
    const w = make()
    await trigger(w, 'Create').trigger('click')
    document.body.click()
    await tick()
    expect(w.find('[role=menu]').exists()).toBe(false)
  })
})

describe('top bar search', () => {
  it('emits input as typed and search on Enter', async () => {
    const w = make()
    const input = w.find('input[type=search]')
    await input.setValue('cas')
    expect(w.emitted('input')?.at(-1)).toEqual(['cas'])
    await w.find('form').trigger('submit')
    expect(w.emitted('search')?.[0]).toEqual(['cas'])
  })

  it('opens a matching repository from the old repos prop', async () => {
    const w = make({ repos: ['alice/game', 'bob/tools'] })
    await w.find('input').setValue('bob')
    await w.find('form').trigger('submit')
    expect(w.emitted('open')?.[0]).toEqual(['bob/tools'])
    expect(w.emitted('search')).toBeUndefined()
  })

  it('focuses the search with / outside inputs only', async () => {
    const w = make()
    const input = w.find('input').element as HTMLInputElement
    const other = document.createElement('textarea')
    document.body.append(other)
    other.focus()
    key(other, '/')
    expect(document.activeElement).toBe(other)
    document.body.focus()
    const e = new KeyboardEvent('keydown', { key: '/', bubbles: true, cancelable: true })
    document.body.dispatchEvent(e)
    await tick()
    expect(e.defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(input)
    other.remove()
  })

  it('shows the / hint to assistive technology as hidden and offers a search button when narrow', () => {
    const w = make()
    expect(w.find('kbd').attributes('aria-hidden')).toBe('true')
    expect(w.find('input').attributes('aria-keyshortcuts')).toBe('/')
    expect(trigger(w, 'Search').attributes('aria-expanded')).toBe('false')
  })

  it('opens the narrow search with the button and closes it on Escape', async () => {
    const w = make()
    const button = trigger(w, 'Search')
    await button.trigger('click')
    expect(button.attributes('aria-expanded')).toBe('true')
    expect(document.activeElement).toBe(w.find('input').element)
    await w.find('form').trigger('keydown', { key: 'Escape' })
    expect(button.attributes('aria-expanded')).toBe('false')
  })
})

describe('top bar navigation drawer', () => {
  it('lists the global links', async () => {
    const w = make({ notifications: 4, locksHeld: 1 })
    await trigger(w, 'Open navigation').trigger('click')
    const text = w.find('nav[aria-label="Main"]').text()
    for (const t of ['Dashboard', 'Repositories', 'Your locks']) {
      expect(text).toContain(t)
    }
  })

  it('names the first entry Home for a visitor and Dashboard when signed in', async () => {
    const out = make({ signedOut: true, user: undefined })
    await trigger(out, 'Open navigation').trigger('click')
    const first = out.find('nav[aria-label="Main"] a')
    expect(first.text()).toBe('Home')
    const inn = make({})
    await trigger(inn, 'Open navigation').trigger('click')
    expect(inn.find('nav[aria-label="Main"] a').text()).toBe('Dashboard')
  })

  it('takes the actions the drawer repeats off narrow bars', async () => {
    const w = make({ locksHeld: 2 })
    const has = (sel: string, name: string) =>
      w
        .find(sel)
        .classes()
        .some((c) => c.includes(name))
    expect(has('[data-locks]', 'wideOnly')).toBe(true)
    expect(has('[data-create]', 'roomyOnly')).toBe(false)
    expect(has('[data-create]', 'wideOnly')).toBe(false)
    expect(has('[data-explore]', 'roomyOnly')).toBe(true)
    await trigger(w, 'Open navigation').trigger('click')
    const menu = w.find('nav[aria-label="Main"]')
    expect(menu.find('a[href="/_/locks"]').text()).toBe('Your locks (2)')
    expect(menu.find('a[href="/_/explore"]').exists()).toBe(true)
    for (const href of ['/_/new', '/_/new-org']) {
      expect(menu.find(`a[href="${href}"]`).exists()).toBe(false)
    }
  })

  it('keeps an expiring lock visible without the pill', async () => {
    const quiet = make({ locksHeld: 2 })
    expect(quiet.find('[data-lock-dot]').exists()).toBe(false)
    expect(quiet.find('[data-menu-button]').attributes('aria-label')).toBe('Open navigation')
    expect(make({ locksHeld: 0, locksExpiring: true }).find('[data-lock-dot]').exists()).toBe(false)
    const w = make({ locksHeld: 3, locksExpiring: true })
    expect(w.find('[data-lock-dot]').exists()).toBe(true)
    expect(w.find('[data-menu-button]').attributes('aria-label')).toBe(
      'Open navigation, a lock expires soon',
    )
    await w.find('[data-menu-button]').trigger('click')
    expect(w.find('nav a[href="/_/locks"]').text()).toBe('Your locks (3, one expires soon)')
  })

  it('lists sign in and theme choices when signed out', async () => {
    const w = make({ signedOut: true, user: undefined })
    await trigger(w, 'Open navigation').trigger('click')
    const menu = w.find('nav[aria-label="Main"]')
    expect(menu.find('a[href="/_/sign-in"]').exists()).toBe(true)
    expect(menu.text()).toContain('Dark theme')
  })
})

describe('top bar named destinations', () => {
  const hrefsIn = (w: ReturnType<typeof mount>) =>
    w.findAll('[role=menu] a[role=menuitem], nav a').map((a) => a.attributes('href'))

  it('shows People and Organizations in the account menu and the narrow main menu', async () => {
    const w = make()
    await trigger(w, 'Account menu').trigger('click')
    expect(hrefsIn(w)).toEqual(expect.arrayContaining(['/_/people', '/_/orgs']))
    document.body.click()
    await tick()
    await trigger(w, 'Open navigation').trigger('click')
    expect(hrefsIn(w)).toEqual(expect.arrayContaining(['/_/people', '/_/orgs']))
    expect(w.find('nav').text()).toContain('People')
    expect(w.find('nav').text()).toContain('Organizations')
  })

  it('lists Your stars and Watching in the account menu, from hrefs', async () => {
    const w = make()
    await trigger(w, 'Account menu').trigger('click')
    expect(hrefsIn(w)).toEqual(expect.arrayContaining(['/alice/-/stars', '/_/watching']))
    expect(w.find('[role=menu]').text()).toContain('Your stars')
    const custom = make({ hrefs: { stars: '/s', watching: '/w' } })
    await trigger(custom, 'Account menu').trigger('click')
    const menu = custom.find('[role=menu]')
    expect(menu.find('a[href="/s"]').text()).toContain('Your stars')
    expect(menu.find('a[href="/w"]').text()).toContain('Watching')
  })

  it('takes the destinations from hrefs', async () => {
    const w = make({ hrefs: { people: '/p', orgs: '/o' } })
    await trigger(w, 'Open navigation').trigger('click')
    expect(hrefsIn(w)).toEqual(expect.arrayContaining(['/p', '/o']))
    expect(hrefsIn(w)).not.toContain('/_/people')
  })

  it('shows an extraAccount entry with a named href once', async () => {
    const w = make({
      extraAccount: [
        { id: 'people', label: 'People', href: '/_/people' },
        { id: 'docs', label: 'Documentation', href: '/docs' },
      ],
    })
    await trigger(w, 'Account menu').trigger('click')
    const hrefs = hrefsIn(w)
    expect(hrefs.filter((h) => h === '/_/people')).toHaveLength(1)
    expect(hrefs).toContain('/docs')
  })

  it('lists extraLinks in the drawer only, without repeating a named one', async () => {
    const w = make({
      extraLinks: [
        { id: 'docs', label: 'Documentation', href: '/docs' },
        { id: 'orgs2', label: 'Orgs', href: '/_/orgs' },
      ],
    })
    await trigger(w, 'Open navigation').trigger('click')
    const hrefs = hrefsIn(w)
    expect(hrefs).toContain('/docs')
    expect(hrefs.filter((h) => h === '/_/orgs')).toHaveLength(1)
    await w.find('button[aria-label="Close"]').trigger('click')
    await tick()
    await trigger(w, 'Account menu').trigger('click')
    expect(hrefsIn(w)).not.toContain('/docs')
  })
})

describe('creating is behind the + only', () => {
  const drawerLinks = (w: ReturnType<typeof mount>) =>
    w.findAll('nav[aria-label="Main"] a').map((a) => a.attributes('href'))

  it('offers nothing to create in the drawer or the owner switcher', async () => {
    const w = make()
    await trigger(w, 'Open navigation').trigger('click')
    const nav = w.find('nav[aria-label="Main"]')
    expect(nav.text()).not.toContain('Create')
    expect(nav.text()).not.toContain('New repository')
    expect(drawerLinks(w)).not.toContain('/_/new')
    expect(drawerLinks(w)).not.toContain('/_/new-org')
    const items = nav.findAll('hr, p, a, button')
    expect(items.at(-1)!.element.tagName).not.toBe('HR')
  })

  it('takes the list of the + menu, and emits create for an item without a link', async () => {
    const createItems = [
      { id: 'new-repo', label: 'New repository', href: '/_/new' },
      { id: 'new-team', label: 'New team' },
    ]
    const w = make({ createItems })
    await trigger(w, 'Create').trigger('click')
    expect(w.findAll('[role=menu] [role=menuitem]').map((i) => i.text())).toEqual([
      'New repository',
      'New team',
    ])
    await w.findAll('[role=menu] [role=menuitem]')[1]!.trigger('click')
    expect(w.emitted('create')).toEqual([['new-team']])

    await trigger(w, 'Open navigation').trigger('click')
    expect(w.find('nav[aria-label="Main"]').text()).not.toContain('New team')
  })

  it('has no + for an access session or an empty list', () => {
    for (const props of [{ hideSettings: true }, { createItems: [] }]) {
      expect(trigger(make(props), 'Create').exists()).toBe(false)
    }
  })
})

describe('drawer items that emit', () => {
  const open = async (props: Record<string, unknown> = {}) => {
    const w = make(props)
    const opener = trigger(w, 'Open navigation')
    ;(opener.element as HTMLElement).focus()
    await opener.trigger('click')
    return { w, opener }
  }
  const pickIn = (w: ReturnType<typeof mount>, text: string) =>
    w
      .findAll('[role=dialog] button')
      .find((b) => b.text().includes(text))!
      .trigger('click')

  it('emits after the drawer has closed and returned focus, for Keyboard shortcuts', async () => {
    for (const [text, event, props] of [['Keyboard shortcuts', 'shortcuts', {}]] as const) {
      const before = document.body.style.overflow
      const { w, opener } = await open(props)
      expect(document.body.style.overflow).toBe('hidden')
      let focused: Element | null = null
      let scroll = ''
      const real = w.vm.$.emit
      w.vm.$.emit = (name: string, ...rest: unknown[]) => {
        if (name === event) {
          focused = document.activeElement
          scroll = document.body.style.overflow
        }
        return real.call(w.vm.$, name, ...rest)
      }
      await pickIn(w, text)
      await tick()
      await tick()
      expect(w.emitted(event)).toHaveLength(1)
      expect(focused).toBe(opener.element)
      expect(scroll).toBe(before)
      expect(w.find('nav[aria-label="Main"]').exists()).toBe(false)
    }
  })

  it('keeps the + button for the default list', () => {
    expect(trigger(make(), 'Create').exists()).toBe(true)
  })
})

describe('top bar warning', () => {
  const warning = { title: 'Server update available', body: 'Running 0.4.9, needs 0.5.0.' }
  const sign = (w: ReturnType<typeof mount>) => w.find('button[data-warning]')
  const tip = (w: ReturnType<typeof mount>) => w.find('[data-warning-tip]')

  it('is absent without a message', () => {
    expect(sign(make()).exists()).toBe(false)
  })

  it('names itself with the whole message and sits before the search', () => {
    const w = make({ warning })
    expect(sign(w).attributes('aria-label')).toBe(
      'Server update available. Running 0.4.9, needs 0.5.0.',
    )
    const search = w.find('input').element
    expect(sign(w).element.compareDocumentPosition(search)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
  })

  it('shows the message on focus, hover and tap, and Escape dismisses it', async () => {
    const w = make({ warning })
    for (const open of ['focus', 'click']) {
      await sign(w).trigger(open)
      expect(tip(w).text()).toContain('Running 0.4.9')
      key(document.body, 'Escape')
      await tick()
      expect(tip(w).exists()).toBe(false)
    }
    await sign(w).element.parentElement!.dispatchEvent(new MouseEvent('mouseenter'))
    await tick()
    expect(tip(w).exists()).toBe(true)
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    await tick()
    expect(tip(w).exists()).toBe(false)
  })
})

describe('top bar warning on phones', () => {
  const warning = { title: 'Server update available' }

  it('keeps Create reachable from the drawer', async () => {
    const createItems = [{ id: 'new-team', label: 'New team' }]
    const w = make({ warning, createItems })
    await w.find('[data-menu-button]').trigger('click')
    const item = () => document.querySelector<HTMLElement>('[data-drawer-create] button')
    expect(item()?.textContent).toContain('New team')
    item()!.click()
    await tick()
    await tick()
    expect(w.emitted('create')).toEqual([['new-team']])
  })

  it('offers nothing to create in the drawer without a warning', async () => {
    const w = make()
    await w.find('[data-menu-button]').trigger('click')
    expect(document.querySelector('[data-drawer-create]')).toBeNull()
  })
})

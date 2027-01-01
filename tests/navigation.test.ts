import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { h, nextTick } from 'vue'
import {
  PynContextSidebar,
  PynGlobalRail,
  PynSettingsLayout,
  PynShell,
  PynTopBar,
  sectionGroups,
} from '../src/index'
import { flyoutPosition } from '../src/state/flyout.state'
import { globalItems, homeGroups, orgGroups, repoGroups } from '../src/stories/nav-data'

const mounted: { unmount: () => void }[] = []
const keep = <T extends { unmount: () => void }>(w: T) => (mounted.push(w), w)
afterEach(() => mounted.splice(0).forEach((w) => w.unmount()))

describe('PynGlobalRail', () => {
  it('names each icon link, marks the current one and reads its count', () => {
    const w = keep(mount(PynGlobalRail, { props: { items: globalItems, current: 'repos' } }))
    const links = w.findAll('a')
    expect(links).toHaveLength(globalItems.length)
    expect(links[1].text()).toContain('Issues')
    expect(links[1].text()).toContain('3 items')
    expect(links[4].attributes('aria-current')).toBe('true')
    expect(w.find('[data-folded]').exists()).toBe(false)
    expect(w.find('[data-expand]').exists()).toBe(false)
  })

  const collapsed = () =>
    keep(
      mount(PynGlobalRail, {
        props: {
          items: globalItems,
          collapsed: true,
          sections: repoGroups,
          sectionCurrent: 'code',
          sectionsLabel: 'forge-game',
        },
        attachTo: document.body,
      }),
    )

  it('folds in the built pages only and asks to expand', async () => {
    const w = collapsed()
    const folded = w.find('[data-folded]')
    expect(folded.attributes('aria-label')).toBe('forge-game')
    expect(folded.findAll('a').map((a) => a.text().split(',')[0])).toEqual([
      'Code',
      'Issues',
      'Milestones',
      'Insights',
      'Policy',
      'Settings',
    ])
    await w.find('[data-expand]').trigger('click')
    expect(w.emitted('expand')).toHaveLength(1)
  })

  const entry = (w: ReturnType<typeof collapsed>, end: string) =>
    w.findAll('[data-folded] li').find((li) => li.find(`a[href$="${end}"]`).exists())!

  it('pops the pages of an item out of it, only for an item with children', async () => {
    const w = collapsed()
    const plain = entry(w, '/milestones')
    await plain.trigger('mouseenter')
    expect(w.find('[data-flyout-head]').text()).toBe('Milestones')
    expect(w.find('[data-flyout] a').exists()).toBe(false)
    expect(plain.find('a').attributes('aria-expanded')).toBeUndefined()
    await plain.trigger('mouseleave')
    await new Promise((done) => setTimeout(done))
    const issues = entry(w, '/issues')
    await issues.trigger('mouseenter')
    const panel = w.find('[data-flyout]')
    expect(panel.attributes('aria-label')).toBe('Issues')
    // Collapsed, the name heads the pages without being one of them.
    const head = panel.find('[data-flyout-head]')
    expect(head.text()).toBe('Issues')
    expect(head.find('a, button, [tabindex]').exists()).toBe(false)
    expect(panel.findAll('a').map((a) => a.text())).toEqual([
      'All issues',
      'Assigned to you',
      'Labels',
    ])
    expect(issues.find('a').attributes('aria-expanded')).toBe('true')
    // The pointer may cut across a neighbour on its way into the panel.
    vi.useFakeTimers()
    await issues.trigger('mouseleave')
    vi.advanceTimersByTime(100)
    await issues.trigger('mouseenter')
    vi.advanceTimersByTime(1000)
    await nextTick()
    expect(w.find('[data-flyout]').exists()).toBe(true)
    await issues.trigger('mouseleave')
    vi.advanceTimersByTime(300)
    await nextTick()
    expect(w.find('[data-flyout]').exists()).toBe(false)
    vi.useRealTimers()
  })

  it('opens on focus, enters with the right arrow and closes with Escape, keeping focus', async () => {
    const w = collapsed()
    const link = entry(w, '/issues').find('a')
    ;(link.element as HTMLElement).focus()
    await nextTick()
    expect(w.find('[data-flyout]').exists()).toBe(true)
    await link.trigger('keydown', { key: 'ArrowRight' })
    await nextTick()
    await nextTick()
    expect(document.activeElement?.textContent).toBe('All issues')
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await nextTick()
    expect(w.find('[data-flyout]').exists()).toBe(false)
    expect(document.activeElement).toBe(link.element)
  })
})

describe('PynNavItem pop-out input', () => {
  const issues = () => {
    const w = keep(
      mount(PynContextSidebar, {
        props: { title: 'forge-game', groups: repoGroups },
        attachTo: document.body,
      }),
    )
    return { w, link: w.find('a[href$="/issues"]') }
  }
  const tap = async (link: ReturnType<typeof issues>['link']) => {
    await link.trigger('pointerdown', { pointerType: 'touch' })
    await link.trigger('mouseenter')
    const click = new MouseEvent('click', { bubbles: true, cancelable: true })
    link.element.dispatchEvent(click)
    await nextTick()
    return click
  }

  it('opens the pages on the first tap and follows the link on the next', async () => {
    const { w, link } = issues()
    const first = await tap(link)
    expect(first.defaultPrevented).toBe(true)
    expect(w.emitted('select')).toBeUndefined()
    expect(w.find('[data-flyout]').exists()).toBe(true)
    const second = await tap(link)
    expect(second.defaultPrevented).toBe(false)
    expect(w.emitted('select')?.[0]?.[0]).toBe('issues')
  })

  it.each(['pointerup', 'pointercancel'])(
    'opens on keyboard focus after a press ended by %s elsewhere',
    async (end) => {
      const { w, link } = issues()
      await link.trigger('pointerdown')
      window.dispatchEvent(new Event(end))
      ;(link.element as HTMLElement).focus()
      await nextTick()
      expect(w.find('[data-flyout]').exists()).toBe(true)
    },
  )
})

describe('PynContextSidebar', () => {
  const repo = (props = {}) =>
    keep(
      mount(PynContextSidebar, {
        props: { title: 'forge-game', groups: repoGroups, current: 'issues', ...props },
      }),
    )

  it('is a named navigation with headings, counts and the current page', () => {
    const w = repo()
    expect(w.find('nav').attributes('aria-label')).toBe('forge-game')
    expect(w.findAll('h2').map((h2) => h2.text())).toEqual([
      'Plan',
      'Build',
      'Understand',
      'Manage',
    ])
    expect(w.find('[aria-current="page"]').text()).toContain('Issues')
    expect(w.find('[aria-current="page"]').text()).toContain('6 items')
    expect(w.find('[data-collapse]').exists()).toBe(false)
  })

  it('shows an arrow and says so for items with children, listed inline in a drawer', () => {
    const w = repo({ current: 'labels' })
    expect(w.findAll('[data-arrow]')).toHaveLength(2)
    expect(w.text()).toContain('has more pages')
    expect(w.find('a[href$="/issues"]').attributes('aria-current')).toBe('true')
    const inline = repo({ inline: true })
    expect(inline.findAll('[data-arrow]')).toHaveLength(0)
    expect(inline.text()).toContain('Assigned to you')
  })

  it('marks what is not built and does not link it without an href', () => {
    const w = repo()
    expect(w.findAll('[data-later]')).toHaveLength(2)
    expect(w.findAll('a').some((a) => a.text().includes('Boards'))).toBe(false)
    expect(w.text()).toContain('coming later')
  })

  it('shows a way back and emits collapse', async () => {
    const w = repo({ back: { href: '/r', label: 'Back to repository' }, collapsible: true })
    expect(w.find('[data-back]').attributes('href')).toBe('/r')
    await w.find('[data-collapse]').trigger('click')
    expect(w.emitted('collapse')).toHaveLength(1)
  })

  it('filters a searchable group and reports the query', async () => {
    const w = keep(mount(PynContextSidebar, { props: { title: 'root', groups: homeGroups } }))
    const input = w.find('input')
    expect(input.attributes('aria-label')).toBe('Find a repository')
    await input.setValue('dot')
    expect(w.text()).toContain('root/dotfiles')
    expect(w.text()).not.toContain('forge-game')
    expect(w.emitted('search')).toEqual([['recent', 'dot']])
    await input.setValue('zzz')
    expect(w.text()).toContain('No matches.')
  })
})

describe('PynGlobalRail folding a sidebar', () => {
  const rail = (props: object) =>
    keep(mount(PynGlobalRail, { props: { items: globalItems, collapsed: true, ...props } }))

  it('keeps the way back and letters a section without an icon', async () => {
    const sections = sectionGroups([
      { id: 'a', label: 'Password', href: '/a' },
      { id: 'b', label: 'SSH keys', href: '/b' },
    ])
    const w = rail({ sections, back: { href: '/r', label: 'Back to repository' } })
    const back = w.find('[data-back]')
    expect(back.attributes('href')).toBe('/r')
    expect(back.attributes('aria-label')).toBe('Back to repository')
    await back.trigger('click')
    expect(w.emitted('back')).toHaveLength(1)
    expect(w.findAll('[data-letters]').map((s) => s.text())).toEqual(['Pa', 'SS'])
  })

  it('does not repeat what an organization sidebar shares with the rail', () => {
    const w = rail({ sections: orgGroups })
    const hrefs = w.findAll('[data-folded] a').map((a) => a.attributes('href'))
    expect(hrefs).toContain('/avalon')
    expect(hrefs).not.toContain('/_/issues')
  })
})

describe('sectionGroups', () => {
  it('keeps headings and icons', () => {
    const groups = sectionGroups([{ id: 'a', label: 'A', href: '/a', group: 'G', icon: 'tag' }])
    expect(groups[0].heading).toBe('G')
    expect(groups[0].items[0].icon).toBe('tag')
  })
})

describe('PynShell navigation', () => {
  const slots = {
    top: (p: { openNav: () => void }) => h('button', { 'data-open': '', onClick: p.openNav }, 'm'),
    rail: (p: { collapsed: boolean }) => h('div', { 'data-rail': String(p.collapsed) }),
    sidebar: (p: { drawer: boolean }) =>
      h('a', { 'data-side': String(p.drawer), href: '#x' }, 'link'),
  }
  const shell = (props = {}) => keep(mount(PynShell, { props, slots, attachTo: document.body }))

  it('hides the sidebar when collapsed', async () => {
    const w = shell()
    expect(w.find('[data-side]').exists()).toBe(true)
    await w.setProps({ collapsed: true })
    expect(w.find('[data-side]').exists()).toBe(false)
    expect(w.find('[data-rail]').attributes('data-rail')).toBe('true')
  })

  it('opens rail and sidebar expanded in one drawer and closes on a link', async () => {
    const w = shell({ collapsed: true })
    await w.find('[data-open]').trigger('click')
    const dialog = w.find('[role="dialog"]')
    expect(dialog.find('[data-rail]').attributes('data-rail')).toBe('false')
    await dialog.find('[data-side="true"]').trigger('click')
    expect(w.find('[role="dialog"]').exists()).toBe(false)
  })

  it('leaves a home rail out until collapsed, and out of the drawer', async () => {
    const w = shell({ railWhenCollapsed: true })
    expect(w.find('[data-rail]').exists()).toBe(false)
    await w.find('[data-open]').trigger('click')
    expect(w.find('[role="dialog"] [data-rail]').exists()).toBe(false)
    await w.setProps({ collapsed: true })
    expect(w.find('[data-nav] [data-rail]').exists()).toBe(true)
  })

  it('keeps the sidebar when there is no rail to take its place', () => {
    const w = keep(
      mount(PynShell, { props: { collapsed: true }, slots: { sidebar: slots.sidebar } }),
    )
    expect(w.find('[data-side]').exists()).toBe(true)
  })

  it('closes a pop-out on Escape before the drawer', async () => {
    const w = keep(
      mount(PynShell, {
        slots: {
          top: slots.top,
          rail: () => h(PynGlobalRail, { items: repoGroups[1]!.items }),
        },
        attachTo: document.body,
      }),
    )
    await w.find('[data-open]').trigger('click')
    const link = w.find('[role="dialog"] a[href$="/issues"]')
    ;(link.element as HTMLElement).focus()
    await nextTick()
    await link.trigger('keydown', { key: 'Escape' })
    expect(w.find('[data-flyout]').exists()).toBe(false)
    expect(w.find('[role="dialog"]').exists()).toBe(true)
    await link.trigger('keydown', { key: 'Escape' })
    expect(w.find('[role="dialog"]').exists()).toBe(false)
  })

  it('takes the owners, extra links and drawer slot of its top bar into the drawer', async () => {
    const w = keep(
      mount(PynShell, {
        slots: {
          top: (p: { openNav: () => void; navOpen: boolean }) =>
            h(
              PynTopBar,
              {
                theme: 'system',
                user: 'root',
                externalMenu: true,
                menuOpen: p.navOpen,
                onMenu: p.openNav,
                owners: [{ name: 'avalon', kind: 'org' }],
                extraLinks: [{ id: 'docs', label: 'Docs', href: '/docs' }],
              },
              { drawer: () => h('a', { href: '/extra', 'data-extra': '' }, 'extra') },
            ),
          sidebar: slots.sidebar,
        },
        attachTo: document.body,
      }),
    )
    await w.find('[data-menu-button]').trigger('click')
    await nextTick()
    const extra = w.find('[role="dialog"] [data-drawer-extra]').element
    expect(extra.textContent).toContain('Docs')
    expect(extra.textContent).toContain('avalon')
    extra.querySelector<HTMLElement>('[data-extra]')!.click()
    await nextTick()
    expect(w.find('[role="dialog"]').exists()).toBe(false)
  })

  it('keeps the old side slot working', () => {
    const w = keep(mount(PynShell, { slots: { side: '<p data-old>old</p>' } }))
    expect(w.find('aside [data-old]').exists()).toBe(true)
    expect(w.find('[data-nav]').exists()).toBe(false)
  })
})

describe('external navigation and settings', () => {
  it('lets the top bar hand the menu button to the host', async () => {
    const w = keep(mount(PynTopBar, { props: { theme: 'system', externalMenu: true } }))
    await w.find('[data-menu-button]').trigger('click')
    expect(w.emitted('menu')).toHaveLength(1)
    expect(w.find('[role="dialog"]').exists()).toBe(false)
  })

  it('drops the section list of a settings layout on request', () => {
    const w = keep(
      mount(PynSettingsLayout, {
        props: {
          sections: [{ id: 'a', label: 'A', href: '/a' }],
          current: 'a',
          label: 'Settings',
          hideNav: true,
        },
      }),
    )
    expect(w.find('nav').exists()).toBe(false)
  })
})

describe('flyoutPosition', () => {
  const item = { top: 100, left: 10, width: 36, height: 36, right: 46 }

  it('joins the panel to the item, top aligned and overlapping its border', () => {
    const at = flyoutPosition(item, 56, 0, 120, 800)
    expect(at.link.width).toBe('46px')
    expect(at.panel.left).toBe('55px')
    expect(at.panel.top).toBe('100px')
  })

  it('grows upward when the window ends below', () => {
    const at = flyoutPosition(item, 56, 0, 120, 160)
    expect(at.up).toBe(true)
    expect(at.panel.top).toBe('16px')
  })
})

describe('PynContextSidebar collapsed', () => {
  const groups = [...orgGroups, homeGroups[2]!]
  const mountSide = (props: object = {}) =>
    keep(
      mount(PynContextSidebar, {
        props: { title: 'avalon', groups, collapsible: true, current: 'overview', ...props },
        attachTo: document.body,
      }),
    )
  const names = (w: ReturnType<typeof mountSide>) =>
    w.findAll('li > a, li > span').map((el) => el.text())

  it('keeps the items and order, leaving searchable lists out', async () => {
    const w = mountSide()
    const recent = homeGroups[2]!.items.length
    const open = names(w).slice(0, -recent)
    await w.setProps({ collapsed: true })
    const icons = names(w)
    expect(w.find('input[type="search"]').exists()).toBe(false)
    expect(icons).toHaveLength(open.length)
    icons.forEach((text, i) => expect(text).toContain(orgGroups.flatMap((g) => g.items)[i]!.label))
    expect(w.find('[aria-current="page"]').text()).toContain('Overview')
    expect(w.find('a[href="/avalon/-/repos"]').text()).toContain('6')
  })

  it('keeps focus on the one button that collapses and expands', async () => {
    const w = mountSide()
    const button = w.get<HTMLButtonElement>('[data-collapse]')
    button.element.focus()
    await button.trigger('click')
    expect(w.emitted('collapse')).toHaveLength(1)
    await w.setProps({ collapsed: true })
    const expand = w.get('[data-expand]')
    expect(document.activeElement).toBe(expand.element)
    await expand.trigger('click')
    expect(w.emitted('expand')).toHaveLength(1)
  })
})

describe('PynContextSidebar pop-out titles', () => {
  it.each([
    [false, false],
    [true, true],
  ])('with collapsed %s shows a header: %s', async (collapsed, header) => {
    const w = keep(
      mount(PynContextSidebar, { props: { title: 'forge-game', groups: repoGroups, collapsed } }),
    )
    await w.find('li:has(> a[href$="/issues"])').trigger('mouseenter')
    expect(w.find('[data-flyout]').exists()).toBe(true)
    expect(w.find('[data-flyout-head]').exists()).toBe(header)
  })
})

describe('PynContextSidebar collapsed pop-out names', () => {
  const side = (groups = repoGroups) =>
    keep(
      mount(PynContextSidebar, {
        props: {
          title: 'forge-game',
          groups,
          collapsed: true,
          collapsible: true,
          back: { href: '/r', label: 'Back to repository' },
        },
        attachTo: document.body,
      }),
    )

  it.each([
    ['[data-back]', 'Back to repository'],
    ['[data-expand]', 'Expand sidebar'],
  ])('names %s on hover and on focus', async (selector, name) => {
    const w = side()
    const control = w.get<HTMLElement>(selector)
    const row = w.get(`li:has(> ${selector})`)
    expect(control.attributes('title')).toBeUndefined()
    await row.trigger('mouseenter')
    expect(w.get('[data-flyout-head]').text()).toBe(name)
    await row.trigger('mouseleave')
    await vi.waitFor(() => expect(w.find('[data-flyout]').exists()).toBe(false))
    control.element.focus()
    await nextTick()
    expect(w.get('[data-flyout-head]').text()).toBe(name)
  })

  it('says a later page is later in its header', async () => {
    const w = side([
      { id: 'g', items: [{ id: 'boards', label: 'Boards', href: '', icon: 'board', later: true }] },
    ])
    await w.get('li:has(> span)').trigger('mouseenter')
    const head = w.get('[data-flyout-head]')
    expect(head.text()).toContain('Later')
    expect(head.find('a, button').exists()).toBe(false)
  })
})

describe('PynContextSidebar pinned items', () => {
  const pinned = [
    { id: 'my-locks', label: 'Locks', href: '/_/locks', icon: 'lock', badge: 0 },
    { id: 'my-pulls', label: 'Pull requests', href: '/_/pulls', icon: 'pull-request' },
  ]
  const side = (props: object = {}) =>
    keep(
      mount(PynContextSidebar, {
        props: { title: 'forge-game', groups: repoGroups, pinned, current: 'my-locks', ...props },
        attachTo: document.body,
      }),
    )

  it.each([false, true])('names, counts and marks them, collapsed %s', async (collapsed) => {
    const w = side({ collapsed, collapsible: true })
    const links = w.findAll('[data-pinned] a')
    expect(links.map((a) => a.attributes('href'))).toEqual(['/_/locks', '/_/pulls'])
    expect(links[0]!.text()).toContain('Locks')
    expect(links[0]!.get('[data-count]').text()).toBe('0')
    expect(links[0]!.attributes('aria-current')).toBe('page')
    expect(links[1]!.find('[data-count]').exists()).toBe(false)
    const second = links[1]!.element as HTMLElement
    second.focus()
    await nextTick()
    expect(w.get('[data-flyout-head]').text()).toBe('Pull requests')
    await links[1]!.trigger('click')
    expect(w.emitted('select')![0]![0]).toBe('my-pulls')
  })

  it('shows them without a collapse button, and adds nothing when empty', () => {
    expect(side().find('[data-pinned]').exists()).toBe(true)
    expect(side({ pinned: [] }).find('[data-pinned]').exists()).toBe(false)
    expect(side({ pinned: [] }).find('[data-collapse]').exists()).toBe(false)
  })
})

describe('PynShell collapsing without a rail', () => {
  const top = (p: { openNav: () => void }) => h('button', { 'data-open': '', onClick: p.openNav })
  const sidebar = (p: { collapsed: boolean; drawer: boolean }) =>
    h('div', { 'data-side': `${p.drawer}:${p.collapsed}` })

  it('tells the sidebar to collapse, but not the drawer', async () => {
    const w = keep(
      mount(PynShell, {
        props: { collapsed: true },
        slots: { top, sidebar },
        attachTo: document.body,
      }),
    )
    expect(w.find('[data-nav] [data-side]').attributes('data-side')).toBe('false:true')
    await w.get('[data-open]').trigger('click')
    expect(w.get('[role="dialog"] [data-side]').attributes('data-side')).toBe('true:false')
  })
})

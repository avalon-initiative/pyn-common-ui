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
import { globalItems, homeGroups, repoGroups } from '../src/stories/nav-data'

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
    await entry(w, '/milestones').trigger('mouseenter')
    expect(w.find('[data-flyout]').exists()).toBe(false)
    const issues = entry(w, '/issues')
    await issues.trigger('mouseenter')
    const panel = w.find('[data-flyout]')
    expect(panel.attributes('aria-label')).toBe('Issues')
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

import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { h, nextTick } from 'vue'
import {
  PynContextSidebar,
  PynGlobalRail,
  PynSettingsLayout,
  PynShell,
  PynTopBar,
  sectionGroups,
} from '../src/index'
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
    expect(folded.findAll('a').map((a) => a.text())).toEqual([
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

  it('opens a card of the group on focus and closes it with Escape, keeping focus', async () => {
    const w = collapsed()
    const issues = w.find('[data-folded] a[href$="/issues"]')
    ;(issues.element as HTMLElement).focus()
    await nextTick()
    const card = w.find('[data-card]')
    expect(card.text()).toContain('Plan')
    expect(card.text()).toContain('Milestones')
    expect(card.text()).toContain('coming later')
    expect(issues.attributes('aria-expanded')).toBe('true')
    ;(card.find('a').element as HTMLElement).focus()
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await nextTick()
    expect(w.find('[data-card]').exists()).toBe(false)
    expect(document.activeElement).toBe(issues.element)
  })

  it('opens on hover only for a group with several pages', async () => {
    const w = collapsed()
    const items = w.findAll('[data-folded] li')
    await items[0].trigger('mouseenter')
    expect(w.find('[data-card]').exists()).toBe(false)
    await items[1].trigger('mouseenter')
    expect(w.find('[data-card]').exists()).toBe(true)
    await items[1].trigger('mouseleave')
    expect(w.find('[data-card]').exists()).toBe(false)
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

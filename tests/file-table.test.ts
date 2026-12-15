import { readFileSync } from 'node:fs'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import {
  MODE_HINTS,
  PynFileList,
  PynFileTree,
  PynLockHolder,
  PynModeBadge,
  PynTabs,
  PynTooltip,
  PynTree,
  rowTime,
} from '../src'
import { lock, now, rootEntries } from '../src/stories/landing-data'

const r = { owner: 'acme', name: 'castle-quest' }
const ago = (hours: number) => new Date(now.getTime() - hours * 3_600_000).toISOString()

describe('PynModeBadge', () => {
  it.each(['shared', 'exclusive', 'mixed'] as const)(
    'names the %s mode for every reader',
    (mode) => {
      const w = mount(PynModeBadge, { props: { mode } })
      const badge = w.find('[role=img]')
      expect(badge.attributes('aria-label')).toBe(MODE_HINTS[mode])
      expect(badge.attributes('tabindex')).toBe('0')
      expect(badge.attributes('data-mode')).toBe(mode)
    },
  )

  it('shows the tooltip on hover and on focus, and Escape hides it', async () => {
    const w = mount(PynModeBadge, { props: { mode: 'exclusive' }, attachTo: document.body })
    expect(w.find('[data-tooltip]').exists()).toBe(false)
    await w.find('[role=img]').trigger('focusin')
    expect(w.find('[data-tooltip]').text()).toBe('Exclusive: one editor at a time')
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await w.vm.$nextTick()
    expect(w.find('[data-tooltip]').exists()).toBe(false)
    await w.trigger('mouseenter')
    expect(w.find('[data-tooltip]').exists()).toBe(true)
    await w.trigger('mouseleave')
    expect(w.find('[data-tooltip]').exists()).toBe(false)
    w.unmount()
  })
})

describe('PynTooltip', () => {
  it('keeps the tip out of the accessibility tree', async () => {
    const w = mount(PynTooltip, {
      props: { text: 'Hint' },
      slots: { default: '<button type="button" aria-label="Hint">?</button>' },
    })
    await w.find('button').trigger('focusin')
    expect(w.find('[data-tooltip]').attributes('aria-hidden')).toBe('true')
  })
})

describe('PynLockHolder', () => {
  const holder = (props: Record<string, unknown>) =>
    mount(PynLockHolder, { props: { now, me: 'jamie', ...props } })

  it('shows another holder in the locked colours', () => {
    const b = holder({ lock: lock('a', 'bob', 300) }).find('[data-holder]')
    expect(b.attributes('data-holder')).toBe('locked')
    expect(b.text()).toBe('bob')
    expect(b.attributes('aria-label')).toBe('Locked by bob, 5h 0m left')
  })

  it('shows my own lock as "you" in the mine colours', () => {
    const b = holder({ lock: lock('a', 'jamie', 30) }).find('[data-holder]')
    expect(b.attributes('data-holder')).toBe('mine')
    expect(b.text()).toBe('you')
  })

  it('counts locked files in a folder', () => {
    const b = holder({ count: 3 }).find('[data-holder]')
    expect(b.text()).toBe('3')
    expect(b.attributes('aria-label')).toBe('3 files locked inside')
    expect(holder({ count: 1 }).find('[role=img]').attributes('aria-label')).toBe(
      '1 file locked inside',
    )
  })

  it('renders nothing without a live lock or count', () => {
    expect(holder({}).find('[data-holder]').exists()).toBe(false)
    expect(holder({ count: 0 }).find('[data-holder]').exists()).toBe(false)
    expect(
      holder({ lock: lock('a', 'bob', -5) })
        .find('[data-holder]')
        .exists(),
    ).toBe(false)
  })
})

describe('rowTime', () => {
  it('prefers the lease left on a live lock', () => {
    expect(rowTime(lock('a', 'bob', 90), ago(2), now)).toMatchObject({
      text: '1h 30m left',
      lease: true,
    })
  })

  it('falls back to the last change, then to nothing', () => {
    expect(rowTime(lock('a', 'bob', -1), ago(2), now)).toMatchObject({
      text: '2 hours ago',
      lease: false,
    })
    expect(rowTime(null, null, now)).toBeNull()
  })
})

describe('file table columns', () => {
  it('orders the tree as mode, name, message, time, lock', () => {
    const entries = [
      { ...rootEntries[0], locked_count: 2 },
      { ...rootEntries[3], mode: 'exclusive' as const, lock: lock('Game.uproject', 'jamie', 120) },
      rootEntries[4],
    ]
    const w = mount(PynTree, { props: { entries, ...r, me: 'jamie', now } })
    const [folder, mine, plain] = w.findAll('tbody tr')
    const cells = folder.findAll('td')
    expect(cells[0].find('[data-mode]').exists()).toBe(false)
    expect(cells[1].text()).toBe('Content')
    expect(cells[3].text()).toBe('2 hours ago')
    expect(cells[4].find('[data-holder]').exists()).toBe(false)
    expect(mine.findAll('td')[3].text()).toBe('2h 0m left')
    expect(mine.find('time').attributes('data-lease')).toBeDefined()
    expect(mine.findAll('td')[4].find('[data-holder=mine]').text()).toBe('you')
    expect(plain.findAll('td')[4].text()).toBe('')
  })

  it('shows no mode or lock on folder rows, whatever they carry', () => {
    const folder = { ...rootEntries[0], kind: 'folder' as const, mode: 'exclusive' as const }
    const w = mount(PynTree, {
      props: { entries: [{ ...folder, lock: lock('Content', 'bob', 45) }], ...r, now },
    })
    const cells = w.findAll('tbody tr')[0].findAll('td')
    expect(cells[0].find('[data-mode]').exists()).toBe(false)
    expect(cells[4].find('[data-holder]').exists()).toBe(false)
  })

  it('draws no lock icon or mode on tree folders', () => {
    const entries = [
      { path: 'Content', name: 'Content', kind: 'folder' as const, mode: 'exclusive' as const },
      { path: 'a.umap', name: 'a.umap', kind: 'file' as const, mode: 'exclusive' as const },
    ]
    const w = mount(PynFileTree, { props: { entries, ...r } })
    const [folder, file] = w.findAll('li[role=treeitem]')
    expect(folder.attributes('data-mode')).toBeUndefined()
    expect(folder.text()).not.toContain('Exclusive')
    expect(file.attributes('data-mode')).toBe('exclusive')
    expect(file.text()).toContain('Exclusive')
  })

  it('lists direct children by name only', () => {
    const w = mount(PynTree, { props: { entries: rootEntries, ...r, now } })
    const names = w.findAll('tbody tr').map((row) => row.findAll('td')[1].text())
    expect(names).toEqual(rootEntries.map((e) => e.name))
  })

  it('orders the flat list as mode, path, time, lock', () => {
    const w = mount(PynFileList, {
      props: {
        now,
        me: 'jamie',
        rows: [
          { path: 'Content/a.umap', mode: 'exclusive', lock: lock('Content/a.umap', 'bob', 45) },
          { path: 'Source/b.cpp', mode: 'shared', revision: 4, last_change_at: ago(3) },
          { path: 'Source/c.cpp', mode: 'shared', revision: 9 },
        ],
      },
    })
    const [locked, changed, old] = w.findAll('li').map((li) => li.element.children)
    expect(locked[0].querySelector('[data-mode=exclusive]')).not.toBeNull()
    expect(locked[1].textContent).toBe('Content/a.umap')
    expect(locked[2].textContent).toBe('45m left')
    expect(locked[3].textContent).toBe('bob')
    expect(changed[2].textContent).toBe('3 hours ago')
    expect(old[2].textContent).toBe('r9')
    expect(old[3].textContent).toBe('')
  })

  it('hides only the time column on narrow screens', () => {
    for (const f of ['PynTree', 'PynFileList']) {
      const scss = readFileSync(`src/styles/${f}.module.scss`, 'utf8')
      const narrow = scss.slice(scss.indexOf('@include m.narrow'))
      expect(narrow).toMatch(/\.time\s*\{[^}]*display: none/)
      expect(narrow).not.toMatch(/\.(mode|lock)\s*\{[^}]*display: none/)
    }
  })
})

describe('PynTabs counter', () => {
  it('draws the count as a compact centred pill', () => {
    const scss = readFileSync('src/styles/PynTabs.module.scss', 'utf8')
    const count = scss.slice(scss.indexOf('.count {'), scss.indexOf('}', scss.indexOf('.count {')))
    expect(count).toMatch(/min-width: 1\.5rem/)
    expect(count).toMatch(/height: 1\.125rem/)
    expect(count).toMatch(/justify-content: center/)
    const w = mount(PynTabs, {
      props: { label: 'Repository', items: [{ label: 'Locks', href: '/l', count: 12 }] },
    })
    expect(w.find('[data-count]').text()).toBe('12')
  })
})

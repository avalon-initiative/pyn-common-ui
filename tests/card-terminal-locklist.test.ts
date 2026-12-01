// PynCard, PynCommandBlock terminal output kinds and PynLockList.
import { flushPromises, mount } from '@vue/test-utils'
import { readFileSync } from 'node:fs'
import { describe, expect, it, vi } from 'vitest'
import { PynAvatar, PynCard, PynCommandBlock, PynLockBadge, PynLockList } from '../src'
import { cardNow, demoLocks, terminalLines } from '../src/stories/public-cards-data'

describe('PynCard', () => {
  it('renders the heading at its level, then the content', () => {
    const w = mount(PynCard, {
      props: { heading: 'Self-host', headingLevel: 2 },
      slots: { default: '<p>Body</p>' },
    })
    expect(w.find('header h2').text()).toBe('Self-host')
    expect(w.find('p').text()).toBe('Body')
    expect(w.element.tagName).toBe('DIV')
    expect(w.attributes('data-accent')).toBeUndefined()
  })

  it('has no header without a heading or header slot', () => {
    const w = mount(PynCard, { slots: { default: 'Body' } })
    expect(w.find('header').exists()).toBe(false)
  })

  it('takes a header slot in place of the heading', () => {
    const w = mount(PynCard, {
      props: { heading: 'Ignored' },
      slots: { header: '<h3>Hosted</h3><span>Coming later</span>' },
    })
    expect(w.find('header').text()).toBe('HostedComing later')
    expect(w.text()).not.toContain('Ignored')
  })

  it('marks a mode accent with its own class', () => {
    const shared = mount(PynCard, { props: { accent: 'shared' } })
    const exclusive = mount(PynCard, { props: { accent: 'exclusive' } })
    expect(shared.attributes('data-accent')).toBe('shared')
    expect(exclusive.attributes('data-accent')).toBe('exclusive')
    expect(shared.classes()).not.toEqual(exclusive.classes())
    const scss = readFileSync('src/styles/PynCard.module.scss', 'utf8')
    expect(scss).toMatch(/\.shared \{\s*border-top-color: var\(--pyn-available\)/)
    expect(scss).toMatch(/\.exclusive \{\s*border-top-color: var\(--pyn-locked\)/)
  })

  it('names a section by its heading and renders as a list item', () => {
    const section = mount(PynCard, { props: { heading: 'Hosted', as: 'section' } })
    expect(section.element.tagName).toBe('SECTION')
    expect(section.find(`#${section.attributes('aria-labelledby')}`).text()).toBe('Hosted')
    const li = mount(PynCard, { props: { heading: 'Hosted', as: 'li' } })
    expect(li.element.tagName).toBe('LI')
    expect(li.attributes('aria-labelledby')).toBeUndefined()
  })
})

describe('PynCommandBlock output kinds', () => {
  it('marks each terminal line with its kind and copies only the commands', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    const w = mount(PynCommandBlock, { props: { lines: terminalLines, label: 'terminal' } })
    const spans = w.findAll('code > span')
    expect(spans.map((s) => s.attributes('data-kind'))).toEqual(terminalLines.map((l) => l.kind))
    expect(spans.map((s) => s.text())).toEqual(terminalLines.map((l) => l.text))
    const [prompt, error, , success, , output] = spans
    expect(prompt.classes()).toHaveLength(2)
    expect(error.classes()).toHaveLength(1)
    expect(success.classes()).toHaveLength(1)
    expect(error.classes()).not.toEqual(success.classes())
    expect(output.classes()).toHaveLength(0)
    await w.find('button').trigger('click')
    await flushPromises()
    expect(writeText).toHaveBeenCalledWith(
      'pyn lock art/hero.psd\npyn lock art/ui/menu.png\npyn status',
    )
  })

  it('mixes plain command strings with terminal lines', () => {
    const w = mount(PynCommandBlock, {
      props: { lines: ['# note', { kind: 'output', text: 'ok' }], label: 'mixed' },
    })
    const spans = w.findAll('code > span')
    expect(spans[0].attributes('data-kind')).toBeUndefined()
    expect(spans[1].attributes('data-kind')).toBe('output')
  })

  it('colours errors and successes from the danger and success tokens', () => {
    const scss = readFileSync('src/styles/PynCommandBlock.module.scss', 'utf8')
    expect(scss).toMatch(/\.error \{\s*color: var\(--pyn-danger\)/)
    expect(scss).toMatch(/\.success \{\s*color: var\(--pyn-success\)/)
    expect(scss).toMatch(/\.typed::before \{[^}]*content: '\$ '[^}]*user-select: none/)
  })
})

describe('PynLockList', () => {
  it('lists each lock with the holder avatar, the path and a lock badge', () => {
    const w = mount(PynLockList, { props: { locks: demoLocks, now: cardNow, me: 'jamie' } })
    const list = w.find('ul')
    expect(list.attributes('aria-label')).toBe('Locked files')
    const rows = list.findAll('li')
    expect(rows).toHaveLength(demoLocks.length)
    expect(rows[0].text()).toContain('art/hero.psd')
    const avatars = w.findAllComponents(PynAvatar)
    expect(avatars.map((a) => a.props('username'))).toEqual(['alice', 'bob', 'jamie'])
    expect(avatars[0].props('name')).toBe('Alice Moreau')
    expect(avatars[0].element.parentElement?.getAttribute('aria-hidden')).toBe('true')
    const badges = w.findAllComponents(PynLockBadge)
    expect(badges.map((b) => b.attributes('data-state'))).toEqual(['locked', 'expiring', 'mine'])
  })

  it('shows a lock icon when the holder is hidden', () => {
    const w = mount(PynLockList, { props: { locks: [{ path: 'art/hero.psd' }], now: cardNow } })
    expect(w.findComponent(PynAvatar).exists()).toBe(false)
    expect(w.find('li svg').exists()).toBe(true)
    expect(w.find('li').text()).toContain('Locked')
  })

  it('has no latest-change header or message column', () => {
    const w = mount(PynLockList, { props: { locks: demoLocks, now: cardNow } })
    expect(w.find('header').exists()).toBe(false)
    expect(w.find('table').exists()).toBe(false)
    expect(w.findAll('li')[0].findAll(':scope > *')).toHaveLength(3)
  })

  it('says so when empty, with a custom label', () => {
    const w = mount(PynLockList, { props: { locks: [], emptyText: 'Nothing locked' } })
    expect(w.find('ul').exists()).toBe(false)
    expect(w.text()).toBe('Nothing locked')
  })
})

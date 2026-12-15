// Public page sections: mode explainer, feature grid, workflow strip, install block, call to action.
import { flushPromises, mount } from '@vue/test-utils'
import { readFileSync } from 'node:fs'
import { compileString } from 'sass'
import { describe, expect, it, vi } from 'vitest'
import {
  PynCallToAction,
  PynCommandBlock,
  PynFeatureGrid,
  PynInstallBlock,
  PynModeExplainer,
  PynWorkflowStrip,
} from '../src'
import {
  featureItems,
  installLines,
  installPoints,
  modePaths,
  policy,
  workflowSteps,
} from '../src/stories/platform-data'

function stubClipboard() {
  const writeText = vi.fn().mockResolvedValue(undefined)
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
  return writeText
}

describe('PynModeExplainer', () => {
  it('shows the policy file highlighted beside every path with its mode', () => {
    const w = mount(PynModeExplainer, { props: { policy, paths: modePaths } })
    const pre = w.find('pre')
    expect(pre.attributes('aria-label')).toBe('.pyn/pyn.toml')
    expect(pre.attributes('tabindex')).toBe('0')
    expect(pre.text()).toContain('[exclusive]')
    expect(pre.find('.hljs-section').exists()).toBe(true)
    expect(w.text()).toContain('.pyn/pyn.toml')

    const list = w.find('ul')
    expect(list.attributes('aria-label')).toBe('Paths')
    const rows = list.findAll('li')
    expect(rows).toHaveLength(modePaths.length)
    expect(rows.map((r) => r.attributes('data-mode'))).toEqual([
      'shared',
      'shared',
      'locked',
      'exclusive',
      'exclusive',
    ])
    expect(rows[0].text()).toContain('src/player/movement.rs')
    expect(rows[0].text()).toContain('Shared')
    expect(rows[2].text()).toContain('Locked by alice')
    expect(rows[2].find('svg').exists()).toBe(true)
    expect(rows[3].text()).toContain('Exclusive')
  })

  it('takes the file name and the list name', () => {
    const w = mount(PynModeExplainer, {
      props: { policy, paths: [], file: 'pyn.toml', pathsLabel: 'Work tree' },
    })
    expect(w.find('pre').attributes('aria-label')).toBe('pyn.toml')
    expect(w.find('ul').attributes('aria-label')).toBe('Work tree')
    expect(w.text()).toContain('Work tree')
  })
})

describe('PynFeatureGrid', () => {
  it('lists each feature as a card with a heading at the given level', () => {
    const w = mount(PynFeatureGrid, { props: { items: featureItems, headingLevel: 4 } })
    const cards = w.findAll('ul > li')
    expect(cards).toHaveLength(featureItems.length)
    expect(cards[0].find('h4').text()).toBe('Locks with leases')
    expect(cards[0].find('svg').exists()).toBe(true)
    expect(w.findAll('h3')).toHaveLength(0)
  })

  it('labels only the features that are not built yet', () => {
    const w = mount(PynFeatureGrid, { props: { items: featureItems, laterLabel: 'Later' } })
    const later = w.findAll('[data-later]')
    expect(later).toHaveLength(1)
    expect(later[0].text()).toContain('Built-in CI')
    expect(later[0].text()).toContain('Later')
    expect(w.findAll('li').filter((li) => li.text().includes('Later'))).toHaveLength(1)
  })

  it('links the whole card when href is set, except for later features', () => {
    const w = mount(PynFeatureGrid, {
      props: {
        items: [
          { title: 'Ready', body: 'Read about it', href: '/guide' },
          { title: 'Later', body: 'Not ready', href: '/future', later: true },
          { title: 'Plain', body: 'No destination' },
        ],
      },
    })

    const cards = w.findAll('ul > li')
    expect(cards[0].findAll('a')).toHaveLength(1)
    expect(cards[0].find('a').attributes('href')).toBe('/guide')
    expect(cards[0].find('a').attributes('aria-label')).toBeUndefined()
    expect(cards[0].find('a').text()).toContain('Read about it')
    expect(cards[1].find('a').exists()).toBe(false)
    expect(cards[2].find('a').exists()).toBe(false)
    const css = compileString(readFileSync('src/styles/PynFeatureGrid.module.scss', 'utf8'), {
      loadPaths: ['src/styles'],
    }).css
    expect(css).toMatch(/:focus-visible\s*\{[^}]*outline:/)
  })
})

describe('PynWorkflowStrip', () => {
  it('is a named ordered list of steps with prompted command blocks', () => {
    const w = mount(PynWorkflowStrip, { props: { steps: workflowSteps, label: 'Workflow' } })
    const list = w.find('ol')
    expect(list.attributes('aria-label')).toBe('Workflow')
    const steps = list.findAll(':scope > li')
    expect(steps).toHaveLength(4)
    expect(steps.map((s) => s.find('h3').text())).toEqual(['Clone', 'Lock', 'Edit', 'Commit'])
    expect(steps[1].find('pre').attributes('aria-label')).toBe('Lock commands')
    expect(steps[1].find('[data-prompt]').exists()).toBe(true)
    expect(steps[0].find('[aria-hidden="true"]').text()).toBe('1')
  })

  it('emits copy with the copied text and the step', async () => {
    const writeText = stubClipboard()
    const w = mount(PynWorkflowStrip, { props: { steps: workflowSteps } })
    await w.findAll('button')[2].trigger('click')
    await flushPromises()
    expect(writeText).toHaveBeenCalledWith('pyn status')
    expect(w.emitted('copy')?.[0]).toEqual(['pyn status', 2])
  })
})

describe('PynCommandBlock prompt', () => {
  it('marks commands, not comments or blank lines, and copies no prompt', async () => {
    const writeText = stubClipboard()
    const w = mount(PynCommandBlock, {
      props: { lines: ['# note', 'pyn lock a.psd', ''], label: 'lock', prompt: true },
    })
    const spans = w.findAll('code > span')
    expect(spans.map((s) => s.classes().length)).toEqual([1, 1, 0])
    expect(spans[0].classes()).not.toEqual(spans[1].classes())
    await w.find('button').trigger('click')
    await flushPromises()
    expect(writeText).toHaveBeenCalledWith('pyn lock a.psd\n')
  })

  it('keeps the prompt to generated content', () => {
    const scss = readFileSync('src/styles/PynCommandBlock.module.scss', 'utf8')
    expect(scss).toMatch(/\.prompt \.command::before \{[^}]*content: '\$ '[^}]*user-select: none/)
  })
})

describe('PynInstallBlock', () => {
  it('is a labelled section with points, actions and a copyable command', async () => {
    const writeText = stubClipboard()
    const w = mount(PynInstallBlock, {
      props: { heading: 'Self-host in minutes', lines: installLines, points: installPoints },
      slots: { actions: '<a href="#guide">Guide</a>' },
    })
    const section = w.find('section')
    expect(w.find(`#${section.attributes('aria-labelledby')}`).text()).toBe('Self-host in minutes')
    expect(w.find('h2').exists()).toBe(true)
    expect(w.findAll('li')).toHaveLength(installPoints.length)
    expect(w.find('a[href="#guide"]').exists()).toBe(true)
    expect(w.find('button').attributes('aria-label')).toBe('Copy install command')
    await w.find('button').trigger('click')
    await flushPromises()
    expect(writeText).toHaveBeenCalledWith(installLines[0])
    expect(w.emitted('copy')?.[0]).toEqual([installLines[0]])
  })

  it('leaves out the check list when there are no points', () => {
    const w = mount(PynInstallBlock, { props: { heading: 'Install', lines: installLines } })
    expect(w.find('ul').exists()).toBe(false)
  })
})

describe('PynCallToAction', () => {
  it('is a section named by its heading, with lede and actions', () => {
    const w = mount(PynCallToAction, {
      props: { heading: 'Get going', lede: 'A line.', headingLevel: 3 },
      slots: { actions: '<a href="#start">Start</a>' },
    })
    const section = w.find('section')
    const heading = w.find(`#${section.attributes('aria-labelledby')}`)
    expect(heading.element.tagName).toBe('H3')
    expect(heading.text()).toBe('Get going')
    expect(w.text()).toContain('A line.')
    expect(w.find('a[href="#start"]').exists()).toBe(true)
  })

  it('takes a rich heading from its slot', () => {
    const w = mount(PynCallToAction, { slots: { heading: '<em>Merge</em> it' } })
    expect(w.find('h2 em').text()).toBe('Merge')
  })
})

describe('Platform story copy', () => {
  it('never mentions price, plans or payment', () => {
    const text = readFileSync('src/stories/platform-data.ts', 'utf8').toLowerCase()
    for (const word of ['free', 'paid', 'price', 'plan', 'payment', 'subscription', 'lfs']) {
      expect(text).not.toMatch(new RegExp(`\\b${word}\\b`))
    }
  })
})

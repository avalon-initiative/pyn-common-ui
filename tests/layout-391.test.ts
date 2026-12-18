import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { PynFileView, PynLocksPage, PynTopBar } from '../src'
import { locksPageLocks, locksPageNow } from '../src/stories/locks-page-data'

const file = { path: 'art/hero.png', name: 'hero.png', type: 'file' }

describe('layout polish', () => {
  it('shows a preview fallback when an image fails to decode', async () => {
    const w = mount(PynFileView, {
      props: {
        owner: 'a',
        name: 'b',
        path: file.path,
        entry: file as never,
        body: { kind: 'image', src: 'blob:x' },
      },
    })
    await w.find('img').trigger('error')
    expect(w.find('img').exists()).toBe(false)
    expect(w.text()).toContain('This image cannot be previewed. Download it to open it.')
  })

  it('shows the select column only when the viewer holds a lock', () => {
    const props = { bulk: true, locks: locksPageLocks, now: locksPageNow }
    expect(
      mount(PynLocksPage, { props: { ...props, me: 'nobody' } })
        .find('input[type="checkbox"]')
        .exists(),
    ).toBe(false)
    expect(
      mount(PynLocksPage, { props: { ...props, me: 'alice' } })
        .find('input[type="checkbox"]')
        .exists(),
    ).toBe(true)
  })

  it('shows "No results" once a search through the top bar finishes empty, not while it runs', async () => {
    const w = mount(PynTopBar, {
      props: { theme: 'light', searchResults: [], searchBusy: true },
      attachTo: document.body,
    })
    const input = w.find('input[type="search"], form input')
    await input.trigger('focusin')
    await input.setValue('zzz')
    const row = () => w.findAll('p').find((p) => p.text() === 'No results')
    expect(row()?.isVisible()).toBe(false)
    await w.setProps({ searchBusy: false })
    expect(row()?.isVisible()).toBe(true)
    expect(input.attributes('aria-expanded')).toBe('false')
    w.unmount()
  })
})

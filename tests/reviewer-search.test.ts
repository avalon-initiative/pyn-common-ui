import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import PynPullSide from '../src/components/PynPullSide.vue'
import { reviewedPull } from '../src/stories/pull-request-data'

const requested = reviewedPull.reviews!.requested_reviewers.map((r) => r.reviewer.user)

describe('PynPullSide reviewer search', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => {
    vi.useRealTimers()
    document.body.innerHTML = ''
  })

  async function open(extra: Record<string, unknown> = {}) {
    const w = mount(PynPullSide, {
      attachTo: document.body,
      props: {
        pull: reviewedPull,
        canRequestReviewers: true,
        reviewerSearchable: true,
        reviewerCandidates: ['aaron', 'zoe'],
        ...extra,
      },
    })
    await w.get('button[aria-label="Request reviewers"]').trigger('click')
    await nextTick()
    return w
  }
  const input = (w: Awaited<ReturnType<typeof open>>) => w.get('input[type="search"]')
  const names = (w: Awaited<ReturnType<typeof open>>) =>
    w.findAll('[role="menuitemcheckbox"]').map((i) => i.text().replace('✓', '').trim())
  const key = async (key: string) => {
    document.activeElement!.dispatchEvent(
      new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }),
    )
    await nextTick()
  }

  it('is a dialog holding the field and a menu, with focus in the field', async () => {
    const w = await open()
    expect(w.get('button[aria-label="Request reviewers"]').attributes('aria-haspopup')).toBe(
      'dialog',
    )
    expect(w.get('[role="dialog"] [role="menu"]').find('input').exists()).toBe(false)
    expect(document.activeElement).toBe(input(w).element)
    expect(names(w)).toEqual([...new Set([...requested, 'aaron', 'zoe'])].sort())
  })

  it('keeps the plain menu without reviewerSearchable', async () => {
    const w = await open({ reviewerSearchable: false })
    expect(w.find('[role="dialog"]').exists()).toBe(false)
    expect(w.find('input').exists()).toBe(false)
    expect(w.findAll('[role="menu"]')).toHaveLength(1)
  })

  it('emits the trimmed query once typing pauses, and filters the requested names', async () => {
    const w = await open()
    await input(w).setValue(' aar')
    await input(w).setValue(' aaron ')
    expect(w.emitted('searchReviewers')).toBeUndefined()
    vi.advanceTimersByTime(250)
    expect(w.emitted('searchReviewers')).toEqual([['aaron']])
    await w.setProps({ reviewerCandidates: ['aaron'] })
    expect(names(w)).toEqual(['aaron'])
  })

  it('restores the unfiltered list when a filtered menu closes', async () => {
    const w = await open()
    await input(w).setValue('zo')
    vi.advanceTimersByTime(250)
    await key('Escape')
    expect(w.emitted('searchReviewers')).toEqual([['zo'], ['']])
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Request reviewers')
  })

  it('announces loading, no matches and errors', async () => {
    const w = await open({ reviewerSearchBusy: true, reviewerCandidates: [] })
    const status = () => w.get('[role="status"]').text()
    expect(status()).toBe('Searching…')
    await w.setProps({ reviewerSearchBusy: false })
    await input(w).setValue('nobody-by-this-name')
    expect(status()).toBe('No matches')
    expect(w.find('[role="menu"]').exists()).toBe(false)
    await w.setProps({ reviewerSearchError: 'Could not search' })
    expect(w.get('[role="alert"]').text()).toBe('Could not search')
  })

  it('moves between the field and the items with the arrows', async () => {
    const w = await open()
    const items = w.findAll('[role="menuitemcheckbox"]').map((i) => i.element)
    await key('ArrowDown')
    expect(document.activeElement).toBe(items[0])
    await key('ArrowUp')
    expect(document.activeElement).toBe(input(w).element)
    await key('ArrowUp')
    expect(document.activeElement).toBe(items.at(-1))
  })

  it('asks for more once, and keeps focus when the last page removes the button', async () => {
    const w = await open({ reviewerHasMore: true })
    const more = () => w.get('[data-more-reviewers]')
    ;(more().element as HTMLElement).focus()
    await more().trigger('click')
    await w.setProps({ reviewerLoadingMore: true })
    expect(more().attributes('aria-disabled')).toBe('true')
    await more().trigger('click')
    expect(w.emitted('moreReviewers')).toHaveLength(1)
    await w.setProps({ reviewerHasMore: false, reviewerLoadingMore: false })
    await nextTick()
    expect(document.activeElement).toBe(input(w).element)
  })

  it('closes when focus leaves the dialog', async () => {
    const w = await open()
    const outside = document.body.appendChild(document.createElement('button'))
    outside.focus()
    await nextTick()
    expect(w.find('[role="dialog"]').exists()).toBe(false)
  })
})

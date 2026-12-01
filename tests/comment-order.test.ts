import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import {
  PynCommentOrder,
  PynDiffThread,
  PynPullRequestPage,
  PynPullTimeline,
  gapInCommentOrder,
  inCommentOrder,
} from '../src'
import { lockfile } from '../src/stories/diff-data'
import { now } from '../src/stories/landing-data'
import {
  discussion,
  pullEvents,
  pullThreads,
  reviewEvents,
  reviewedPull,
} from '../src/stories/pull-request-data'

const mounted: ReturnType<typeof mount>[] = []
const make = ((c: object, o: object) => {
  const w = mount(c as never, { attachTo: document.body, ...o })
  mounted.push(w)
  return w
}) as typeof mount
afterEach(() => mounted.splice(0).forEach((w) => w.unmount()))

const repo = { owner: 'acme', name: 'castle-quest', now }
const kinds = (w: ReturnType<typeof mount>) =>
  w.findAll('[aria-label=Timeline] > li').map((li) => li.attributes('data-kind'))

describe('inCommentOrder', () => {
  it('keeps oldest first by default and reverses for newest first without mutating', () => {
    const items = [1, 2, 3, 4]
    expect(inCommentOrder(items)).toEqual([1, 2, 3, 4])
    expect(inCommentOrder(items, 'oldest_first')).not.toBe(items)
    expect(inCommentOrder(items, 'newest_first')).toEqual([4, 3, 2, 1])
    expect(inCommentOrder(items, 'newest_first', 1)).toEqual([1, 4, 3, 2])
    expect(items).toEqual([1, 2, 3, 4])
  })
})

describe('gapInCommentOrder', () => {
  it('places a gap before items[at] in either order, never above the pinned items', () => {
    // [d, a, b, c] newest first with d pinned shows [d, c, b, a].
    expect(gapInCommentOrder(4, 2)).toBe(2)
    expect(gapInCommentOrder(4, 4)).toBe(4)
    expect(gapInCommentOrder(4, 2, 'newest_first', 1)).toBe(3)
    expect(gapInCommentOrder(4, 4, 'newest_first', 1)).toBe(1)
    expect(gapInCommentOrder(4, 0, 'newest_first', 1)).toBe(4)
    expect(gapInCommentOrder(4, 0, 'oldest_first', 1)).toBe(1)
    expect(gapInCommentOrder(0, 0, 'newest_first', 1)).toBe(0)
  })
})

describe('PynPullTimeline load more', () => {
  const events = [
    { id: 'd', kind: 'comment' as const, actor: pullEvents[0]!.actor, at: pullEvents[0]!.at },
    ...pullEvents,
  ]

  it('shows no load more without hasMore', () => {
    const w = make(PynPullTimeline, { props: { ...repo, events, moreAt: 1 } })
    expect(w.find('[data-kind=more]').exists()).toBe(false)
  })

  it('puts load more after the newest loaded event by default', async () => {
    const w = make(PynPullTimeline, { props: { ...repo, events, pinFirst: true, hasMore: true } })
    expect(kinds(w)).toEqual(['comment', 'comment', 'closed', 'reopened', 'more'])
    await w.find('[data-kind=more] button').trigger('click')
    expect(w.emitted('more')).toHaveLength(1)
    await w.setProps({ order: 'newest_first' })
    expect(kinds(w)).toEqual(['comment', 'more', 'reopened', 'closed', 'comment'])
  })

  it('hides the middle at moreAt with the count in the label', async () => {
    const w = make(PynPullTimeline, {
      props: { ...repo, events, pinFirst: true, hasMore: true, moreAt: 2, hiddenCount: 37 },
    })
    expect(kinds(w)).toEqual(['comment', 'comment', 'more', 'closed', 'reopened'])
    expect(w.find('[data-kind=more] button').text()).toBe('Load 37 more')
    await w.setProps({ order: 'newest_first' })
    expect(kinds(w)).toEqual(['comment', 'reopened', 'closed', 'more', 'comment'])
  })

  it('disables the button and announces loading while busy', () => {
    const w = make(PynPullTimeline, {
      props: { ...repo, events, hasMore: true, moreAt: 2, busy: true },
    })
    const button = w.find('[data-kind=more] button')
    expect(button.attributes('disabled')).toBeDefined()
    expect(button.text()).toBe('Loading…')
    expect(w.find('[data-kind=more] [role=status]').text()).toBe('Loading more')
  })
})

describe('PynPullTimeline order', () => {
  it('lists events oldest first by default', () => {
    const w = make(PynPullTimeline, { props: { ...repo, events: pullEvents } })
    expect(kinds(w)).toEqual(['comment', 'closed', 'reopened'])
    expect(w.find('ol').attributes('data-order')).toBe('oldest_first')
  })

  it('lists events newest first, keeping a pinned first event on top', () => {
    const w = make(PynPullTimeline, {
      props: { ...repo, events: pullEvents, order: 'newest_first' },
    })
    expect(kinds(w)).toEqual(['reopened', 'closed', 'comment'])
    const pinned = make(PynPullTimeline, {
      props: { ...repo, events: pullEvents, order: 'newest_first', pinFirst: true },
    })
    expect(kinds(pinned)).toEqual(['comment', 'reopened', 'closed'])
  })
})

describe('PynDiffThread order', () => {
  const bodies = (w: ReturnType<typeof mount>) =>
    w.findAll('[data-comment]').map((c) => c.find('[class*=body]').text())

  it('lists replies oldest first by default and newest first on request', () => {
    const thread = pullThreads[0]!
    expect(bodies(make(PynDiffThread, { props: { ...repo, thread } }))).toEqual([
      'Is the 3.0 bump on purpose?',
      'Yes, the new allocator needs it.',
    ])
    expect(
      bodies(make(PynDiffThread, { props: { ...repo, thread, order: 'newest_first' } })),
    ).toEqual(['Yes, the new allocator needs it.', 'Is the 3.0 bump on purpose?'])
  })
})

describe('PynPullRequestPage order', () => {
  const base = { ...repo, pull: reviewedPull, basePath: '/acme/castle-quest/pulls/42' }

  it('keeps the description on top and the rest newest first', () => {
    const w = make(PynPullRequestPage, {
      props: { ...base, events: reviewEvents, order: 'newest_first' },
    })
    expect(w.find('[aria-label=Timeline] > li').text()).toContain('Adds Level02')
    expect(kinds(w)).toEqual(['comment', ...reviewEvents.map((e) => e.kind).reverse()])
  })

  it('passes the order to the line threads on Files changed', () => {
    const w = make(PynPullRequestPage, {
      props: { ...base, tab: 'files', files: [lockfile], discussion, order: 'newest_first' },
    })
    const first = w.find('[data-thread="1"] [data-comment]')
    expect(first.text()).toContain('Yes, the new allocator needs it.')
  })
})

describe('PynCommentOrder', () => {
  const radio = (w: ReturnType<typeof mount>, v: string) => w.find(`input[value=${v}]`)

  it('checks the current order, oldest first by default, with labelled radios', () => {
    const w = make(PynCommentOrder, { props: {} })
    expect(radio(w, 'oldest_first').element).toHaveProperty('checked', true)
    expect(w.find('legend').text()).toBe('Show comments')
    expect(w.findAll('label').map((l) => l.text())).toEqual([
      'Oldest firstRead a conversation from the start.',
      'Newest firstSee the latest reply at the top.',
    ])
    const help = w.find(`#${w.find('fieldset').attributes('aria-describedby')}`)
    expect(help.exists()).toBe(true)
    const named = make(PynCommentOrder, { props: { order: 'newest_first' } })
    expect(radio(named, 'newest_first').element).toHaveProperty('checked', true)
  })

  it('emits the order picked, but not the current one again', async () => {
    const w = make(PynCommentOrder, { props: { order: 'oldest_first' } })
    await radio(w, 'newest_first').setValue(true)
    expect(w.emitted('change')).toEqual([['newest_first']])
    await w.setProps({ order: 'newest_first' })
    await radio(w, 'newest_first').trigger('change')
    expect(w.emitted('change')).toHaveLength(1)
  })

  it('disables the choice while busy and snaps back when a change is refused', async () => {
    const busy = make(PynCommentOrder, { props: { busy: true } })
    expect(busy.find('fieldset').attributes()).toHaveProperty('disabled')
    expect(busy.find('[role=status]').text()).toBe('Saving…')
    expect(busy.find('section').attributes('aria-busy')).toBe('true')

    const w = make(PynCommentOrder, { props: { order: 'oldest_first' } })
    await radio(w, 'newest_first').setValue(true)
    await w.setProps({ error: 'The preference could not be saved.' })
    expect(radio(w, 'oldest_first').element).toHaveProperty('checked', true)
    expect(w.find('[role=alert]').text()).toBe('The preference could not be saved.')
  })
})

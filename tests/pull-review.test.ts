import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import {
  PynCommentForm,
  PynDiffFile,
  PynDiffThread,
  PynDiffView,
  PynMergeBox,
  PynPullRequestPage,
  PynPullReviews,
  PynPullSide,
  PynPullTimeline,
  PynReviewForm,
  PynReviewRuleSettings,
} from '../src'
import { mergeBlockers, mergeStatus } from '../src/state/pull-request.state'
import {
  eventLine,
  mayResolve,
  placeThreads,
  reviewComments,
  reviewSummary,
  reviewerRows,
  rowKeys,
  threadContext,
  threadCounts,
} from '../src/state/review.state'
import { lockfile } from '../src/stories/diff-data'
import { now } from '../src/stories/landing-data'
import {
  approvedStatus,
  changesRequestedStatus,
  discussion,
  openPull,
  pullThreads,
  reviewEvents,
  reviewRule,
  reviewStatus,
  reviewedPull,
} from '../src/stories/pull-request-data'

const mounted: ReturnType<typeof mount>[] = []
const make = ((c: object, o: object) => {
  const w = mount(c as never, { attachTo: document.body, ...o })
  mounted.push(w)
  return w
}) as typeof mount
afterEach(() => mounted.splice(0).forEach((w) => w.unmount()))

describe('review state', () => {
  it('keys a context line on both sides and a changed line on its own', () => {
    expect(rowKeys({ kind: 'context', oldNo: 3, newNo: 4, text: '' })).toEqual([
      'left:3',
      'right:4',
    ])
    expect(rowKeys({ kind: 'delete', oldNo: 3, text: '' })).toEqual(['left:3'])
    expect(rowKeys({ kind: 'add', newNo: 4, text: '' })).toEqual(['right:4'])
  })

  it('places threads on shown lines and the rest apart', () => {
    const { at, rest } = placeThreads(lockfile, pullThreads)
    expect(at.get('right:22')?.map((t) => t.id)).toEqual([1])
    expect(at.get('left:24')?.map((t) => t.id)).toEqual([2])
    expect(rest.map((t) => t.id)).toEqual([3])
    const hidden = { ...pullThreads[0]!, id: 9, line: 5000 }
    expect(placeThreads(lockfile, [hidden]).rest).toHaveLength(1)
    expect(placeThreads(lockfile, [{ ...hidden, path: 'other' }]).rest).toHaveLength(0)
  })

  it('lists awaited reviewers first, then standing reviews', () => {
    expect(reviewerRows(reviewStatus).map((r) => [r.reviewer.user, r.state])).toEqual([
      ['alex', 'requested'],
      ['sam', 'approve'],
      ['riley', 'comment'],
    ])
    expect(reviewerRows(undefined)).toEqual([])
  })

  it('summarises the review rule', () => {
    expect(reviewSummary(reviewStatus)).toMatchObject({
      tone: 'attention',
      title: 'Review required',
    })
    expect(reviewSummary(reviewStatus).text).toContain('At least 2 approving reviews')
    expect(reviewSummary(changesRequestedStatus)).toMatchObject({ tone: 'danger' })
    expect(reviewSummary(changesRequestedStatus).text).toContain('riley')
    expect(reviewSummary(approvedStatus)).toMatchObject({
      tone: 'success',
      title: 'Changes approved',
    })
  })

  it('blocks the merge while the rule refuses it', () => {
    expect(mergeBlockers(reviewedPull, 'jamie')).toEqual(['reviews'])
    expect(mergeStatus(reviewedPull, 'jamie').title).toBe('Review required')
    const changes = { ...reviewedPull, reviews: changesRequestedStatus }
    expect(mergeStatus(changes, 'jamie')).toMatchObject({ tone: 'danger' })
    const ok = { ...reviewedPull, reviews: approvedStatus }
    expect(mergeBlockers(ok, 'jamie')).toEqual([])
    expect(mergeStatus(ok, 'jamie').tone).toBe('success')
  })

  it('words review events and lets the thread starter resolve', () => {
    expect(eventLine(reviewEvents[2]!).verb).toBe('approved these changes')
    expect(eventLine(reviewEvents[1]!).verb).toBe('requested a review from alex')
    expect(eventLine(reviewEvents[4]!).verb).toBe("dismissed riley's review")
    expect(mayResolve(pullThreads[0]!, 'sam')).toBe(true)
    expect(mayResolve(pullThreads[0]!, 'jamie')).toBe(false)
    expect(mayResolve(pullThreads[0]!, 'jamie', true)).toBe(true)
    expect(threadCounts(pullThreads)).toEqual({ resolved: 1, total: 3 })
  })
})

describe('PynPullTimeline review events', () => {
  it('shows a review with a body as a card and the rest as lines', () => {
    const w = make(PynPullTimeline, {
      props: { events: reviewEvents, owner: 'acme', name: 'castle-quest', now },
    })
    const items = w.findAll('li')
    expect(items[1]!.text()).toContain('requested a review from alex')
    expect(items[2]!.find('article').exists()).toBe(true)
    expect(items[2]!.text()).toContain('approved these changes')
    expect(items[2]!.text()).toContain('waves feel fair')
    expect(items[3]!.find('article').exists()).toBe(false)
    expect(items[3]!.text()).toContain('requested changes')
    expect(items[4]!.find('[data-dismiss-message]').text()).toBe('Addressed in the latest push.')
  })
})

describe('PynMergeBox with reviews', () => {
  it('counts approvals from the review status and disables the merge', () => {
    const w = make(PynMergeBox, { props: { pull: reviewedPull, me: 'jamie', now } })
    expect(w.find('[data-status]').text()).toBe('Review required')
    expect(w.find('[data-approvals]').text()).toBe('1 of 2 required')
    expect(w.find('[data-segment=approvals] [data-bar]').exists()).toBe(true)
    expect(w.find('[data-merge]').attributes('disabled')).toBeDefined()
  })
})

describe('PynPullReviews', () => {
  it('lists reviewers and dismisses with a message', async () => {
    const w = make(PynPullReviews, {
      props: { status: changesRequestedStatus, now, canDismiss: true },
    })
    expect(w.find('[data-review-title]').text()).toBe('Changes requested')
    await w.find('[data-dismiss]').trigger('click')
    expect(w.emitted('update:dismissing')?.[0]).toEqual([9])
    await w.setProps({ dismissing: 9 })
    const dialog = document.body.querySelector('[role=dialog]')!
    const confirm = [...dialog.querySelectorAll('button')].find(
      (b) => b.textContent?.trim() === 'Dismiss review',
    )!
    expect(confirm.disabled).toBe(true)
    const area = dialog.querySelector('textarea')!
    area.value = 'Fixed in 3f2a'
    area.dispatchEvent(new Event('input'))
    await w.vm.$nextTick()
    confirm.click()
    expect(w.emitted('dismiss')?.[0]).toEqual([{ review: 9, message: 'Fixed in 3f2a' }])
  })

  it('offers no dismiss on comment reviews or without the permission', () => {
    expect(
      make(PynPullReviews, { props: { status: reviewStatus } })
        .find('[data-dismiss]')
        .exists(),
    ).toBe(false)
    const w = make(PynPullReviews, { props: { status: reviewStatus, canDismiss: true } })
    expect(w.findAll('[data-dismiss]')).toHaveLength(1)
    expect(w.find('[data-reviewer=riley] [data-stale]').exists()).toBe(true)
    expect(w.find('[data-unresolved]').text()).toContain('1 unresolved conversation')
  })
})

describe('PynReviewForm', () => {
  it('opens on demand and submits the chosen outcome', async () => {
    const w = make(PynReviewForm, { props: { canApprove: true } })
    await w.find('[data-review-open]').trigger('click')
    expect(w.emitted('update:adding')?.[0]).toEqual([true])
    await w.setProps({ adding: true })
    expect(w.find('[data-submit]').attributes('disabled')).toBeDefined()
    await w.find('input[value=approve]').setValue(true)
    expect(w.find('[data-submit]').attributes('disabled')).toBeUndefined()
    await w.find('form').trigger('submit')
    expect(w.emitted('submit')?.[0]).toEqual([{ state: 'approve', body: '' }])
  })

  it('needs a body to request changes, and allows a bare comment with pending lines', async () => {
    const w = make(PynReviewForm, { props: { canApprove: true, adding: true } })
    await w.find('input[value=request_changes]').setValue(true)
    expect(w.find('[data-submit]').attributes('disabled')).toBeDefined()
    await w.find('textarea').setValue('Please split this up')
    expect(w.find('[data-submit]').attributes('disabled')).toBeUndefined()
    const pending = make(PynReviewForm, { props: { adding: true, pending: 2 } })
    expect(pending.find('[data-pending-note]').text()).toContain('2 pending line comments')
    expect(pending.find('[data-submit]').attributes('disabled')).toBeUndefined()
  })

  it('offers only Comment without the right to approve', async () => {
    const w = make(PynReviewForm, {
      props: { adding: true, approveNote: 'Authors cannot approve their own pull request.' },
    })
    expect(w.find('input[value=approve]').attributes('disabled')).toBeDefined()
    expect(w.find('input[value=request_changes]').attributes('disabled')).toBeDefined()
    expect(w.find('[data-approve-note]').text()).toContain('Authors cannot approve')
    await w.find('[data-cancel]').trigger('click')
    expect(w.emitted('update:adding')?.[0]).toEqual([false])
  })
})

describe('PynPullSide reviewers', () => {
  it('lists reviewers and toggles requests from the menu', async () => {
    const w = make(PynPullSide, {
      props: { pull: reviewedPull, canRequestReviewers: true, reviewerCandidates: ['sam'] },
    })
    expect(w.find('[data-section=reviewers]').exists()).toBe(true)
    expect(w.findAll('[data-reviewer]').map((r) => r.attributes('data-state'))).toEqual([
      'requested',
      'approve',
      'comment',
    ])
    await w.find('[data-section=reviewers] button[aria-haspopup=menu]').trigger('click')
    const items = w.findAll('[role^=menuitem]')
    expect(items.map((i) => i.text().replace(/[^a-z]/g, ''))).toEqual(['alex', 'sam'])
    expect(items[0]!.attributes('aria-checked')).toBe('true')
    expect(items.every((i) => i.attributes('role') === 'menuitemcheckbox')).toBe(true)
    await items[1]!.trigger('click')
    expect(w.emitted('requestReviewer')?.[0]).toEqual(['sam'])
    // A multi menu stays open for the next pick.
    await w.findAll('[role^=menuitem]')[0]!.trigger('click')
    expect(w.emitted('removeReviewer')?.[0]).toEqual(['alex'])
  })

  it('keeps Reviewers unsupported without review data and hides the menu when read-only', () => {
    const none = make(PynPullSide, { props: { pull: openPull } })
    expect(none.find('[data-section=reviewers]').text()).not.toContain('Awaiting')
    const ro = make(PynPullSide, { props: { pull: reviewedPull } })
    expect(ro.find('[data-section=reviewers] button[aria-haspopup=menu]').exists()).toBe(false)
  })
})

describe('PynDiffFile line comments', () => {
  const props = { file: lockfile, now, discussion }

  it('shows threads under their lines and the rest below the file', () => {
    const w = make(PynDiffFile, { props })
    const rows = w.findAll('[data-thread-row]')
    expect(rows.length).toBeGreaterThanOrEqual(2)
    expect(w.find('[data-thread="1"]').text()).toContain('3.0')
    expect(w.find('[data-thread="2"]').attributes('data-resolved')).toBeDefined()
    expect(w.find('[data-rest] [data-thread="3"]').text()).toContain('Outdated')
    expect(w.find('[data-pending]').text()).toContain('Check this checksum')
  })

  it('opens a comment form on a line and submits single or review comments', async () => {
    const w = make(PynDiffFile, { props })
    await w.find('[data-add-comment]').trigger('click')
    expect(w.emitted('compose')?.[0]).toEqual([{ path: 'Cargo.lock', side: 'right', line: 19 }])
    await w.setProps({
      discussion: { ...discussion, composing: { path: 'Cargo.lock', side: 'left', line: 22 } },
    })
    const form = w.findComponent(PynCommentForm)
    expect(form.props('altSubmitLabel')).toBe('Add review comment')
    await form.find('textarea').setValue('Why?')
    await form.find('form').trigger('submit')
    expect(w.emitted('comment')?.[0]).toEqual([
      { path: 'Cargo.lock', side: 'left', line: 22, body: 'Why?' },
    ])
    await form.find('[data-alt-submit]').trigger('click')
    expect(w.emitted('pend')?.[0]).toEqual([
      { path: 'Cargo.lock', side: 'left', line: 22, body: 'Why?' },
    ])
    await w.find('[data-discard]').trigger('click')
    expect(w.emitted('discard')?.[0]).toEqual([discussion.pending![0]])
  })

  it('splits comment buttons by side', async () => {
    const w = make(PynDiffFile, { props: { ...props, layout: 'split' } })
    const labels = w.findAll('[data-add-comment]').map((b) => b.attributes('aria-label'))
    expect(labels).toContain('Comment on base line 22')
    expect(labels).toContain('Comment on head line 22')
    expect(w.find('[data-thread="1"]').exists()).toBe(true)
  })

  it('has no comment buttons or threads without a discussion', () => {
    const w = make(PynDiffFile, { props: { file: lockfile, now } })
    expect(w.find('[data-add-comment]').exists()).toBe(false)
    expect(w.find('[data-thread-row]').exists()).toBe(false)
  })

  it('passes reply, resolve and unresolve up with the thread id', async () => {
    const w = make(PynDiffFile, { props })
    await w.find('[data-thread="1"] [data-reply]').trigger('click')
    expect(w.emitted('replyTo')?.[0]).toEqual([1])
    await w.find('[data-thread="1"] [data-resolve]').trigger('click')
    expect(w.emitted('resolve')?.[0]).toEqual([1])
    await w.find('[data-thread="2"] [data-toggle]').trigger('click')
    await w.find('[data-thread="2"] [data-unresolve]').trigger('click')
    expect(w.emitted('unresolve')?.[0]).toEqual([2])
  })
})

describe('PynDiffThread', () => {
  const base = { owner: 'acme', name: 'castle-quest', now }

  it('collapses a resolved thread and replies through the form', async () => {
    const resolved = make(PynDiffThread, { props: { ...base, thread: pullThreads[1]! } })
    expect(resolved.find('[data-comment]').exists()).toBe(false)
    expect(resolved.text()).toContain('Resolved by jamie')
    const w = make(PynDiffThread, {
      props: { ...base, thread: pullThreads[0]!, canReply: true, replying: true },
    })
    expect(w.findAll('[data-comment]')).toHaveLength(2)
    await w.find('textarea').setValue('Thanks')
    await w.find('form').trigger('submit')
    expect(w.emitted('reply')?.[0]).toEqual(['Thanks'])
    await w.find('[data-cancel]').trigger('click')
    expect(w.emitted('update:replying')?.[0]).toEqual([false])
  })
})

describe('PynReviewRuleSettings', () => {
  it('saves only a changed, valid rule', async () => {
    const w = make(PynReviewRuleSettings, { props: { rule: reviewRule } })
    expect(w.find('[data-save]').attributes('disabled')).toBeDefined()
    await w.find('[data-approvals]').setValue('11')
    expect(w.find('[data-save]').attributes('disabled')).toBeDefined()
    await w.find('[data-approvals]').setValue('3')
    await w.findAll('input[role=switch]')[0]!.setValue(true)
    await w.find('form').trigger('submit')
    expect(w.emitted('save')?.[0]).toEqual([
      { required_approvals: 3, dismiss_stale_approvals: true, block_on_requested_changes: true },
    ])
  })

  it('shows a read-only rule without the save button', () => {
    const w = make(PynReviewRuleSettings, { props: { rule: reviewRule, readonly: true } })
    expect(w.find('[data-save]').exists()).toBe(false)
    expect(w.find('[data-approvals]').attributes('disabled')).toBeDefined()
  })
})

describe('PynPullRequestPage reviews', () => {
  const base = {
    pull: reviewedPull,
    basePath: '/acme/castle-quest/pulls/42',
    owner: 'acme',
    name: 'castle-quest',
    me: 'jamie',
    now,
  }

  it('shows the review summary and form on the overview', async () => {
    const w = make(PynPullRequestPage, {
      props: { ...base, canReview: true, canApprove: true, reviewing: true },
    })
    expect(w.findComponent(PynPullReviews).exists()).toBe(true)
    await w.find('input[value=approve]').setValue(true)
    await w.find('[data-review-form]').trigger('submit')
    expect(w.emitted('review')?.[0]).toEqual([{ state: 'approve', body: '' }])
  })

  it('passes the discussion and its events through Files changed', async () => {
    const w = make(PynPullRequestPage, {
      props: { ...base, tab: 'files', files: [lockfile], discussion, canReview: true },
    })
    expect(w.find('[data-review-open] [data-pending]').text()).toBe('1')
    await w.find('[data-thread="1"] [data-resolve]').trigger('click')
    expect(w.emitted('resolve')?.[0]).toEqual([1])
  })

  it('offers no review on a closed pull request', () => {
    const w = make(PynPullRequestPage, {
      props: { ...base, pull: { ...reviewedPull, state: 'closed' }, canReview: true },
    })
    expect(w.findComponent(PynReviewForm).exists()).toBe(false)
  })
})

describe('review fixes', () => {
  const pend = (line: number, path = 'Cargo.lock') => ({
    path,
    side: 'right' as const,
    line,
    body: `on ${line}`,
  })

  it('lists pending comments on lines no longer shown below the file, removable', async () => {
    const w = make(PynDiffFile, {
      props: {
        file: lockfile,
        now,
        discussion: { ...discussion, pending: [pend(22), pend(5000)] },
      },
    })
    const rest = w.find('[data-rest]')
    expect(rest.find('[data-pending] [data-where]').text()).toContain('line 5000')
    await rest.find('[data-discard]').trigger('click')
    expect(w.emitted('discard')?.[0]).toEqual([pend(5000)])
  })

  it('keeps a comment form on a line not shown, with the app-held draft', () => {
    const w = make(PynDiffFile, {
      props: {
        file: lockfile,
        now,
        discussion: {
          ...discussion,
          composing: { path: 'Cargo.lock', side: 'right', line: 5000 },
          draft: 'kept',
          error: 'New commits arrived',
        },
      },
    })
    const form = w.find('[data-rest]').findComponent(PynCommentForm)
    expect(form.props('modelValue')).toBe('kept')
    expect(form.props('error')).toBe('New commits arrived')
  })

  it('shows a resolve error on the thread acted on', () => {
    const w = make(PynDiffFile, {
      props: { file: lockfile, now, discussion: { ...discussion, acting: 1, error: 'refused' } },
    })
    expect(w.find('[data-thread="1"]').text()).toContain('refused')
    expect(w.find('[data-thread="2"]').text()).not.toContain('refused')
  })

  it('lists threads and pending comments on paths the diff does not list', () => {
    const gone = { ...pullThreads[0]!, id: 9, path: 'gone.txt' }
    const w = make(PynDiffView, {
      props: {
        files: [lockfile],
        discussion: { ...discussion, threads: [gone], pending: [pend(3, 'gone.txt')] },
      },
    })
    const section = w.find('[data-elsewhere]')
    expect(section.find('[data-thread="9"] [data-where]').text()).toContain('gone.txt')
    expect(section.find('[data-pending]').text()).toContain('on 3')
  })

  it('names the review block ahead of locks', () => {
    const locked = {
      ...reviewedPull,
      locks: [{ path: 'a', owner: 'sam', acquired_at: '2026-11-01T00:00:00Z' }] as never,
    }
    expect(mergeStatus(locked, 'jamie').title).toBe('Review required')
  })

  it('keeps the standing review of a re-requested reviewer dismissible', () => {
    const status = {
      ...changesRequestedStatus,
      requested_reviewers: [{ reviewer: { user: 'riley', display_name: 'Riley Chen' } }],
    }
    expect(reviewerRows(status)[0]).toMatchObject({
      state: 'requested',
      standing: 'request_changes',
      review: 9,
    })
    const w = make(PynPullReviews, { props: { status, canDismiss: true } })
    expect(w.find('[data-reviewer=riley] [data-standing]').text()).toContain('requested changes')
    expect(w.find('[data-reviewer=riley] [data-dismiss]').exists()).toBe(true)
  })

  it('lets nobody resolve on a frozen owner', () => {
    expect(mayResolve(pullThreads[0]!, 'sam', true, true)).toBe(false)
    const w = make(PynDiffFile, {
      props: { file: lockfile, now, discussion: { ...discussion, frozen: true } },
    })
    expect(w.find('[data-resolve]').exists()).toBe(false)
  })

  it('adds a review comment on Ctrl+Enter while a review is pending', async () => {
    const w = make(PynDiffFile, {
      props: {
        file: lockfile,
        now,
        discussion: { ...discussion, composing: { path: 'Cargo.lock', side: 'right', line: 21 } },
      },
    })
    const form = w.findComponent(PynCommentForm)
    await form.find('textarea').setValue('later')
    await form.find('textarea').trigger('keydown', { key: 'Enter', ctrlKey: true })
    expect(w.emitted('pend')?.[0]).toMatchObject([{ line: 21, body: 'later' }])
    expect(w.emitted('comment')).toBeUndefined()
  })

  it('moves focus into the composer and back to its line button', async () => {
    const w = make(PynDiffFile, { props: { file: lockfile, now, discussion } })
    await w.setProps({
      discussion: { ...discussion, composing: { path: 'Cargo.lock', side: 'right', line: 21 } },
    })
    await flushPromises()
    expect(document.activeElement?.tagName).toBe('TEXTAREA')
    ;(document.activeElement as HTMLElement).blur()
    await w.setProps({ discussion })
    await flushPromises()
    expect(document.activeElement?.getAttribute('data-key')).toBe('right:21')
  })

  it('focuses the reply form, then the Reply button, and the toggle after resolving', async () => {
    const base = { owner: 'acme', name: 'castle-quest', now, canReply: true, canResolve: true }
    const w = make(PynDiffThread, { props: { ...base, thread: pullThreads[0]! } })
    await w.setProps({ replying: true })
    await flushPromises()
    expect(document.activeElement?.tagName).toBe('TEXTAREA')
    ;(document.activeElement as HTMLElement).blur()
    await w.setProps({ replying: false })
    await flushPromises()
    expect(document.activeElement?.hasAttribute('data-reply')).toBe(true)
    ;(document.activeElement as HTMLElement).blur()
    await w.setProps({ thread: { ...pullThreads[0]!, resolved: true } })
    await flushPromises()
    expect(document.activeElement?.hasAttribute('data-toggle')).toBe(true)
  })
})

describe('review line comments in the conversation', () => {
  const props = {
    events: reviewEvents,
    owner: 'acme',
    name: 'castle-quest',
    now,
    threads: pullThreads,
    basePath: '/acme/castle-quest/pulls/42',
  }
  const reviews = (w: ReturnType<typeof mount>) =>
    w.findAll('li[data-kind="reviewed"]').map((li) => li.findAll('[data-line-comment]'))

  it('lists them under their review, with or without a summary', () => {
    const w = make(PynPullTimeline, { props })
    const [approval, changes] = reviews(w)
    expect(approval!.map((c) => c.find('a').text())).toEqual(['Cargo.lock, head line 22'])
    expect(approval![0]!.find('[data-markdown] strong').text()).toBe('3.0')
    expect(changes!.map((c) => c.find('a').attributes('href'))).toEqual([
      '/acme/castle-quest/pulls/42/files#thread-2',
      '/acme/castle-quest/pulls/42/files#thread-3',
    ])
    expect(changes![0]!.text()).toContain('base line 24')
    expect(changes![1]!.text()).toContain('head line 240')
    expect(changes![1]!.find('[data-outdated-label]').exists()).toBe(true)
    expect(w.findAll('[data-line-comment]')).toHaveLength(3)
    expect(w.text()).not.toContain('Yes, the new allocator needs it.')
  })

  it('sanitizes a comment and shows no link without a base path', () => {
    const t = pullThreads[0]!
    const bad = { ...t.comments[0]!, body: '<img src=x onerror="alert(1)"><script>x()</script>' }
    const w = make(PynPullTimeline, {
      props: { ...props, basePath: undefined, threads: [{ ...t, comments: [bad] }] },
    })
    const item = w.find('[data-line-comment]')
    expect(item.find('a').exists()).toBe(false)
    expect(item.html()).not.toContain('onerror')
    expect(item.find('script').exists()).toBe(false)
  })

  it('matches nothing when neither side names a review', () => {
    expect(reviewComments(pullThreads, undefined)).toEqual([])
    expect(reviewComments(pullThreads, null)).toEqual([])
    const events = reviewEvents.map((e) => ({ ...e, review: undefined }))
    const w = make(PynPullTimeline, { props: { ...props, events } })
    expect(w.find('[data-line-comment]').exists()).toBe(false)
  })

  it('takes the diff lines up to the commented one', () => {
    const [head, base, outdated] = pullThreads
    const lines = threadContext([lockfile], head!)
    expect(lines).toHaveLength(3)
    expect(lines.at(-1)!.newNo).toBe(22)
    expect(threadContext([lockfile], base!).at(-1)!.oldNo).toBe(24)
    expect(threadContext([lockfile], outdated!)).toEqual([])
    expect(threadContext([], head!)).toEqual([])
    expect(threadContext([lockfile], { ...head!, line: 5000 })).toEqual([])
  })

  it('is wired by the page, and the link target exists on Files changed', () => {
    const base = {
      pull: reviewedPull,
      basePath: '/acme/castle-quest/pulls/42',
      owner: 'acme',
      name: 'castle-quest',
      events: reviewEvents,
      files: [lockfile],
      discussion,
    }
    const overview = make(PynPullRequestPage, { props: base })
    expect(overview.findAll('[data-line-comment]')).toHaveLength(3)
    expect(overview.findAll('[data-context]')).toHaveLength(2)
    const files = make(PynPullRequestPage, { props: { ...base, tab: 'files' } })
    for (const t of pullThreads) expect(files.find(`article#thread-${t.id}`).exists()).toBe(true)
  })
})

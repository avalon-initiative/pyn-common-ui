import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import {
  PynDiffThread,
  PynPullRequestHeader,
  PynPullRequestPage,
  PynPullReviews,
  PynReviewForm,
} from '../src'
import { lockfile } from '../src/stories/diff-data'
import { now } from '../src/stories/landing-data'
import {
  changesRequestedStatus,
  discussion,
  openPull,
  pullThreads,
  reviewedPull,
} from '../src/stories/pull-request-data'

const mounted: ReturnType<typeof mount>[] = []
const make = ((c: object, o: object) => {
  const w = mount(c as never, { attachTo: document.body, ...o })
  mounted.push(w)
  return w
}) as typeof mount
afterEach(() => mounted.splice(0).forEach((w) => w.unmount()))

const base = {
  pull: reviewedPull,
  basePath: '/acme/castle-quest/pulls/42',
  owner: 'acme',
  name: 'castle-quest',
  me: 'jamie',
  now,
}
const text = (w: ReturnType<typeof mount>) =>
  (w.find('textarea').element as HTMLTextAreaElement).value

describe('PynReviewForm text', () => {
  it('keeps its own text unbound, as before', async () => {
    const w = make(PynReviewForm, { props: { adding: true, canApprove: true } })
    await w.find('textarea').setValue('Looks fine')
    expect(text(w)).toBe('Looks fine')
    await w.find('[data-review-form]').trigger('submit')
    expect(w.emitted('submit')![0]).toEqual([{ state: 'comment', body: 'Looks fine' }])
  })

  it('reports the summary and outcome and shows what the app holds', async () => {
    const w = make(PynReviewForm, { props: { adding: true, canApprove: true, body: 'Held' } })
    expect(text(w)).toBe('Held')
    await w.find('textarea').setValue('Held more')
    expect(w.emitted('update:body')![0]).toEqual(['Held more'])
    await w.find('input[value=approve]').setValue(true)
    expect(w.emitted('update:verdict')![0]).toEqual(['approve'])
  })

  it('clears the text when the form closes', async () => {
    const w = make(PynReviewForm, { props: { adding: true, body: 'x' } })
    await w.setProps({ adding: false })
    expect(w.emitted('update:body')!.at(-1)).toEqual([''])
  })
})

describe('PynDiffThread reply text', () => {
  const thread = pullThreads[0]!
  const props = { thread, owner: 'acme', name: 'castle-quest', canReply: true, replying: true }

  it('keeps its own text unbound', async () => {
    const w = make(PynDiffThread, { props })
    await w.find('textarea').setValue('A reply')
    expect(text(w)).toBe('A reply')
  })

  it('reports the reply as typed', async () => {
    const w = make(PynDiffThread, { props: { ...props, draft: 'Held' } })
    expect(text(w)).toBe('Held')
    await w.find('textarea').setValue('Held on')
    expect(w.emitted('update:draft')![0]).toEqual(['Held on'])
  })
})

describe('PynPullReviews dismiss message', () => {
  it('reports the message and shows what the app holds', async () => {
    const w = make(PynPullReviews, {
      props: { status: changesRequestedStatus, canDismiss: true, dismissing: 1, message: 'Stale' },
    })
    expect(text(w) || document.querySelector('textarea')!.value).toBe('Stale')
    const area = document.querySelector('textarea')!
    area.value = 'Stale now'
    area.dispatchEvent(new Event('input'))
    expect(w.emitted('update:message')![0]).toEqual(['Stale now'])
  })
})

describe('PynPullRequestHeader title edit', () => {
  it('reports that the editor is open and its text', async () => {
    const w = make(PynPullRequestHeader, { props: { pull: openPull, now, editable: true } })
    await w.find('[aria-label="Edit title"]').trigger('click')
    expect(w.emitted('update:editing')![0]).toEqual([true])
    expect(w.emitted('update:draft')![0]).toEqual([openPull.title])
  })

  it('opens with the held text', () => {
    const w = make(PynPullRequestHeader, {
      props: { pull: openPull, now, editable: true, editing: true, draft: 'Half a new title' },
    })
    expect((w.find('input').element as HTMLInputElement).value).toBe('Half a new title')
  })
})

describe('PynPullRequestPage unsent text', () => {
  it('keeps the review summary when switching from Overview to Files changed', async () => {
    const w = make(PynPullRequestPage, {
      props: { ...base, canReview: true, reviewing: true, files: [lockfile], discussion },
    })
    await w.find('[data-review-form] textarea').setValue('My summary')
    await w.setProps({ tab: 'files' })
    expect((w.find('[data-review-form] textarea').element as HTMLTextAreaElement).value).toBe(
      'My summary',
    )
    expect(w.emitted('update:reviewBody')!.at(-1)).toEqual(['My summary'])
  })

  it('keeps a reply to a line comment thread across tabs and reports it', async () => {
    const w = make(PynPullRequestPage, {
      props: {
        ...base,
        tab: 'files',
        files: [lockfile],
        discussion: { ...discussion, replying: pullThreads[0]!.id },
      },
    })
    await w.find('[data-thread] textarea').setValue('Half a reply')
    expect(w.emitted('update:replyDraft')!.at(-1)).toEqual(['Half a reply'])
    await w.setProps({ tab: 'overview' })
    await w.setProps({ tab: 'files' })
    expect((w.find('[data-thread] textarea').element as HTMLTextAreaElement).value).toBe(
      'Half a reply',
    )
  })

  it('reports an edited description', async () => {
    const w = make(PynPullRequestPage, { props: { ...base, editable: true } })
    await w.find('[data-edit]').trigger('click')
    expect(w.emitted('update:editingBody')![0]).toEqual([true])
    expect(w.emitted('update:bodyDraft')![0]).toEqual([reviewedPull.body])
  })
})

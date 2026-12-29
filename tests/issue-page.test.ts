import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { PynIssueForm, PynIssuePage } from '../src'
import { issue, issueTimeline } from '../src/stories/issue-data'
import { now } from '../src/stories/landing-data'

const props = { issue, timeline: issueTimeline, owner: 'acme', name: 'castle-quest', now }
const page = (more: Record<string, unknown> = {}) =>
  mount(PynIssuePage, { props: { ...props, ...more } })
const button = (w: ReturnType<typeof page>) => w.find('[data-state-button]')

describe('PynIssuePage', () => {
  it('shows the description, comments and events, marking the team-only comment', () => {
    const w = page()
    expect(w.find('h1').text()).toContain('#51')
    const items = w.findAll('li[data-kind]')
    expect(items.map((i) => i.attributes('data-kind'))).toEqual([
      'comment',
      'labeled',
      'assigned',
      'comment',
      'comment',
      'retitled',
      'closed',
      'reopened',
    ])
    expect(items.map((i) => i.find('[data-internal]').exists()).indexOf(true)).toBe(4)
    expect(items[3]!.find('[data-edited]').exists()).toBe(true)
    expect(items[6]!.text()).toContain('closed this as completed')
  })

  it('skips event kinds it does not know, keeping the gap in place', () => {
    const unknown = { id: 'x', kind: 'pinned', actor: issue.author, at: issue.createdAt }
    const w = page({ timeline: [unknown, ...issueTimeline], hasMore: true, moreAt: 2 })
    const kinds = w.findAll('li[data-kind]').map((i) => i.attributes('data-kind'))
    expect(kinds.slice(0, 3)).toEqual(['comment', 'labeled', 'more'])
    expect(kinds).not.toContain('pinned')
  })

  it('offers only what the viewer may do', () => {
    const w = page()
    expect(w.find('[data-new-comment]').exists()).toBe(false)
    expect(button(w).exists()).toBe(false)
    expect(w.find('[data-edit]').exists()).toBe(false)
    expect(w.find('[aria-haspopup]').exists()).toBe(false)
    expect(page({ canComment: true }).find('[data-new-comment]').exists()).toBe(true)
    expect(page({ canReopen: true }).find('[data-state-button]').exists()).toBe(false)
  })

  it('comments, and closes with the chosen reason and the typed text', async () => {
    const w = page({ canComment: true, canClose: true })
    await button(w).trigger('click')
    await w.find('[data-new-comment] textarea').setValue('Fixed')
    await w.find('[data-new-comment]').trigger('submit')
    await w.find('button[aria-label="Choose why the issue is closed"]').trigger('click')
    await w.findAll('[role="menuitemradio"]')[1]!.trigger('click')
    expect(button(w).text()).toBe('Comment and close as not planned')
    await button(w).trigger('click')
    expect(w.emitted('submitComment')).toEqual([['Fixed']])
    expect(w.emitted('close')).toEqual([
      [{ reason: 'completed', body: '' }],
      [{ reason: 'not_planned', body: 'Fixed' }],
    ])
  })

  it('reopens a closed issue', async () => {
    const closed = { ...issue, state: 'closed' }
    const w = page({ issue: closed, canReopen: true })
    await button(w).trigger('click')
    expect(w.emitted('reopen')).toEqual([['']])
  })

  it('edits a comment and closes the editor when the new text arrives', async () => {
    const w = page({ editableComments: ['c1'] })
    await w.find('[data-edit]').trigger('click')
    await w.find('[data-comment-form] textarea').setValue('Changed')
    await w.find('[data-comment-form]').trigger('submit')
    expect(w.emitted('saveComment')).toEqual([[{ id: 'c1', body: 'Changed' }]])
    const saved = issueTimeline.map((e) => (e.id === 'c1' ? { ...e, body: 'Changed' } : e))
    await w.setProps({ timeline: saved })
    expect(w.find('[data-comment-form]').exists()).toBe(false)
  })

  it('toggles assignees and labels', async () => {
    const w = page({ canAssign: true, assigneeCandidates: ['robin'], canLabel: true, labels: [] })
    await w.find('button[aria-label="Edit assignees"]').trigger('click')
    const people = w.findAll('[role="menuitemcheckbox"]')
    await people.find((p) => p.text().includes('robin'))!.trigger('click')
    await people.find((p) => p.text().includes('jamie'))!.trigger('click')
    expect(w.emitted('assign')).toEqual([['robin']])
    expect(w.emitted('unassign')).toEqual([['jamie']])
  })
})

describe('PynIssueForm', () => {
  it('asks for a title and submits it trimmed', async () => {
    const w = mount(PynIssueForm)
    await w.trigger('submit')
    expect(w.text()).toContain('Enter a title.')
    expect(w.emitted('submit')).toBeUndefined()
    await w.find('input').setValue('  Broken gate ')
    await w.trigger('submit')
    expect(w.emitted('submit')).toEqual([[{ title: 'Broken gate', body: '', type: 'issue' }]])
  })
})

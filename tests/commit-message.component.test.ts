import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { PynCommitMessage, PynLatestChange, PynPullCommits } from '../src'
import type { PullCommit, Revision } from '../src'

const message = 'Fix seam\nin wall\n\nTiling was off.\nMips regenerated.\n'

describe('PynCommitMessage', () => {
  it('shows no toggle without a description', () => {
    const w = mount(PynCommitMessage, { props: { message: 'Only a subject' } })
    expect(w.text()).toBe('Only a subject')
    expect(w.find('button').exists()).toBe(false)
  })

  it('toggles the description from a named, labelled button', async () => {
    const w = mount(PynCommitMessage, { props: { message } })
    const btn = w.find('button')
    expect(w.find('a').exists()).toBe(false)
    expect(w.text()).toContain('Fix seam in wall')
    expect(btn.attributes('aria-label')).toBe('Description of Fix seam in wall')
    expect(btn.attributes('aria-expanded')).toBe('false')
    expect(btn.attributes('title')).toBe('Show description')
    const body = w.find('pre')
    expect(btn.attributes('aria-controls')).toBe(body.attributes('id'))
    expect((body.element as HTMLElement).style.display).toBe('none')

    await btn.trigger('click')
    expect(btn.attributes('aria-expanded')).toBe('true')
    expect(btn.attributes('title')).toBe('Hide description')
    expect((body.element as HTMLElement).style.display).not.toBe('none')
    expect(body.text()).toBe('Tiling was off.\nMips regenerated.')
  })

  it('links the subject when given a href', () => {
    const w = mount(PynCommitMessage, { props: { message, href: '/c/1' } })
    expect(w.find('a').attributes('href')).toBe('/c/1')
    expect(w.find('a').text()).toBe('Fix seam in wall')
  })
})

describe('commit messages in other lists', () => {
  it('pull request commits show the subject and a toggle', () => {
    const commit: PullCommit = {
      id: 'a'.repeat(40),
      message,
      author: { user: 'jamie' },
      committed_at: '2026-10-08T10:00:00Z',
      href: '/c/1',
    }
    const w = mount(PynPullCommits, { props: { commits: [commit] } })
    expect(w.find('a').text()).toBe('Fix seam in wall')
    expect(w.find('button[aria-expanded]').exists()).toBe(true)
  })

  it('the latest change line shows the subject and a toggle', () => {
    const change: Revision = {
      id: 1,
      path: 'a',
      author: 'alice',
      message,
      created_at: '2026-10-08T10:00:00Z',
      commit: 'abcdef0123456789',
      mode: 'shared',
    }
    const w = mount(PynLatestChange, { props: { change } })
    expect(w.text()).toContain('Fix seam in wall')
    expect(w.find('button[aria-expanded]').attributes('aria-label')).toBe(
      'Description of Fix seam in wall',
    )
  })

  it('names the link of a commit without a message', () => {
    const w = mount(PynCommitMessage, { props: { message: '', href: '/c/1', stretch: true } })
    expect(w.find('a').text()).toBe('(no message)')
    expect(w.find('button').exists()).toBe(false)
  })
})

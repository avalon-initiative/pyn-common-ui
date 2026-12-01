import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PynCommitHeader, authoredAt, distinctCommitter, shortHash } from '../src'
import type { Commit } from '../src'

const H = '7b3e9a0c41d2f5e6a7b8c9d0e1f2a3b4c5d6e7f8091a2b3c4d5e6f708192a3b4'
const P1 = 'c05f2e8d17a94b3c6d5e4f3a2b1c0d9e8f7a6b5c4d3e2f1a0b9c8d7e6f5a4b3c'
const P2 = 'e9c7a5b3d1f0e2c4a6b8d0f2e4c6a8b0d2f4e6c8a0b2d4f6e8c0a2b4d6f8e0a2'
const alice = { name: 'alice', email: 'alice@example.com', offset_minutes: 0 }
const now = new Date('2026-10-09T12:00:00Z')
const base: Commit = {
  id: H,
  parents: [P1],
  author: alice,
  committer: alice,
  created_at: '2026-10-08T12:00:00Z',
  authored_at: '2026-10-07T12:00:00Z',
  message: 'Move the wall\n\n  keep *this* as written\nsecond line\n',
  revisions: [],
}
const mountWith = (commit: Partial<Commit>, props: Record<string, unknown> = {}) =>
  mount(PynCommitHeader, { props: { commit: { ...base, ...commit }, now, ...props } })

afterEach(() => vi.restoreAllMocks())

describe('commit helpers', () => {
  it('prefers the author time and spots a different committer', () => {
    expect(authoredAt(base)).toBe('2026-10-07T12:00:00Z')
    expect(authoredAt({ ...base, authored_at: null })).toBe(base.created_at)
    expect(distinctCommitter(base)).toBeNull()
    expect(distinctCommitter({ ...base, committer: null })).toBeNull()
    expect(
      distinctCommitter({ ...base, committer: { ...alice, email: 'ALICE@example.com' } }),
    ).toBeNull()
    expect(distinctCommitter({ ...base, committer: { ...alice, name: 'bob' } })?.name).toBe('bob')
  })
})

describe('PynCommitHeader', () => {
  it('shows the subject as an h1 and the body as preformatted text', () => {
    const w = mountWith({})
    expect(w.find('h1').text()).toBe('Move the wall')
    const pre = w.find('pre[data-body]')
    expect(pre.element.textContent).toBe('  keep *this* as written\nsecond line\n')
    expect(pre.find('em').exists()).toBe(false)
  })

  it('takes the heading level and drops the body when there is none', () => {
    const w = mountWith({ message: 'Only a subject' }, { level: 2 })
    expect(w.find('h1').exists()).toBe(false)
    expect(w.find('h2').text()).toBe('Only a subject')
    expect(w.find('pre').exists()).toBe(false)
  })

  it('names an empty message', () => {
    expect(mountWith({ message: '\n' }).find('h1').text()).toBe('No commit message')
  })

  it('shows the author with the author time, and the committer only when different', () => {
    const w = mountWith({})
    expect(w.find('[data-author]').text()).toBe('alice authored 2 days ago')
    expect(w.find('[data-author] time').attributes('datetime')).toBe(base.authored_at)
    expect(w.find('[data-committer]').exists()).toBe(false)
    const c = mountWith({ committer: { name: 'bob', email: 'bob@example.com', offset_minutes: 0 } })
    expect(c.find('[data-committer]').text()).toBe('and bob committed 1 day ago')
    expect(c.find('[data-committer] time').attributes('datetime')).toBe(base.created_at)
  })

  it('shows the short hash and copies the full one', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    const w = mountWith({})
    const commit = w.find('[data-commit]')
    expect(commit.find('code').text()).toBe(shortHash(H))
    expect(shortHash(H)).toHaveLength(10)
    expect(commit.find('code').attributes('title')).toBe(H)
    const btn = commit.find('button')
    expect(btn.attributes('aria-label')).toBe(`Copy commit ${shortHash(H)}`)
    await btn.trigger('click')
    await new Promise((r) => setTimeout(r))
    expect(writeText).toHaveBeenCalledWith(H)
    expect(w.emitted('copy')).toEqual([[H]])
    vi.unstubAllGlobals()
  })

  it('lists no parents for a root commit, one for a plain commit, two for a merge', () => {
    expect(mountWith({ parents: [] }).find('[data-parents]').exists()).toBe(false)
    const one = mountWith({})
    expect(one.find('[data-parents] dt').text()).toBe('1 parent')
    expect(one.find('[data-parents] code').text()).toBe(shortHash(P1))
    expect(one.find('[data-parents] a').exists()).toBe(false)
    const merge = mountWith({ parents: [P1, P2] }, { parentHref: (c: string) => `/c/${c}` })
    expect(merge.find('[data-parents] dt').text()).toBe('2 parents')
    const links = merge.findAll('[data-parents] a')
    expect(links.map((a) => a.text())).toEqual([shortHash(P1), shortHash(P2)])
    expect(links.map((a) => a.attributes('href'))).toEqual([`/c/${P1}`, `/c/${P2}`])
  })

  it('shows Browse files and the signature badge only when given', () => {
    const plain = mountWith({})
    expect(plain.text()).not.toContain('Browse files')
    expect(plain.find('[data-signature]').exists()).toBe(false)
    const w = mountWith(
      { verification: { state: 'verified', signer: 'alice' } },
      { browseHref: '/t' },
    )
    const browse = w.findAll('a').find((a) => a.text() === 'Browse files')
    expect(browse?.attributes('href')).toBe('/t')
    expect(w.find('[data-signature]').attributes('data-signature')).toBe('verified')
  })
})

import { mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import { afterEach, describe, expect, it } from 'vitest'
import {
  PynAccessPage,
  PynAccessSessionBanner,
  PynAccounts,
  PynActivity,
  PynAttention,
  PynAudit,
  PynBranchesPage,
  PynCommitHeader,
  PynDashboardActivity,
  PynFileEditor,
  PynHistory,
  PynLatestChange,
  PynMembers,
  PynOrgMembers,
  PynOrgPendingInvitations,
  PynPerson,
  PynPolicyConflictNotice,
  PynPullCommits,
  PynTeamDetail,
  isAccountName,
  personHrefKey,
} from '../src'
import { accessRoles, directRows } from '../src/stories/access-page-data'
import { plainCommit } from '../src/stories/commit-data'
import { lockedEntry } from '../src/stories/file-data'
import { orgMembers, teams } from '../src/stories/org-data'
import { aliceIdentity } from '../src/stories/person-data'

const mounted: ReturnType<typeof mount>[] = []
afterEach(() => mounted.splice(0).forEach((w) => w.unmount()))
const make = (component: object, props: object, build?: (u: string) => string | undefined) => {
  const w = mount(component as never, {
    props: props as never,
    attachTo: document.body,
    global: { provide: build ? { [personHrefKey as symbol]: build } : {} },
  })
  mounted.push(w)
  return w
}
const profile = (u: string) => `/${encodeURIComponent(u)}`
const calls: string[] = []
const spy = (u: string) => (calls.push(u), profile(u))

describe('PynPerson links', () => {
  it('stays plain text without a builder', () => {
    const w = make(PynPerson, { name: 'alice', account: true })
    expect(w.find('a').exists()).toBe(false)
    expect(w.html()).toBe('alice')
  })

  it('links a known account to the provided profile address', () => {
    const w = make(PynPerson, { name: 'alice', account: true }, profile)
    expect(w.find('a').attributes('href')).toBe('/alice')
    expect(w.find('a').text()).toBe('alice')
  })

  it('does not link a written name with no identity and no account claim', () => {
    expect(make(PynPerson, { name: 'alice' }, profile).find('a').exists()).toBe(false)
  })

  it('links the avatar and names of a person with an identity as one link, hiding the avatar from readers', () => {
    const w = make(PynPerson, { name: 'alice', identity: aliceIdentity }, profile)
    expect(w.findAll('a')).toHaveLength(1)
    expect(w.find('a img').exists()).toBe(true)
    expect(w.find('a [role="img"]').attributes('aria-hidden')).toBe('true')
  })

  it('links a renamed account to its current name, and a gone account to nothing', () => {
    const renamed = make(PynPerson, { name: 'alice', current: 'alicia', account: true }, profile)
    expect(renamed.find('a').attributes('href')).toBe('/alicia')
    expect(
      make(PynPerson, { name: 'alice', current: null, account: true }, profile).find('a').exists(),
    ).toBe(false)
  })

  it('takes href over the builder, and null leaves it plain', () => {
    expect(make(PynPerson, { name: 'a', href: '/x' }, profile).find('a').attributes('href')).toBe(
      '/x',
    )
    expect(
      make(PynPerson, { name: 'a', href: null, account: true }, profile).find('a').exists(),
    ).toBe(false)
    expect(
      make(PynPerson, { name: 'ab', account: true }, () => undefined)
        .find('a')
        .exists(),
    ).toBe(false)
  })

  it('calls the builder only for a valid account name', () => {
    const odd = [
      '/evil.example',
      'https://evil.example',
      '//evil.example',
      'javascript:alert(1)',
      'Bob/studio',
      'a?b',
      'a#b',
      '',
      ' ',
      'a',
      '-bob',
      '_bob',
      'bob.smith',
      'bob smith',
      'BOB',
      'a'.repeat(40),
      '../x',
    ]
    calls.length = 0
    for (const name of odd) {
      const w = make(PynPerson, { name, account: true }, spy)
      expect(w.find('a').exists(), name).toBe(false)
    }
    expect(calls).toEqual([])
    for (const name of ['ab', 'a1', '9lives', 'bob_smith', 'bob-smith', 'a'.repeat(39)]) {
      expect(isAccountName(name), name).toBe(true)
    }
    expect(make(PynPerson, { name: 'bob', account: true }, spy).find('a').attributes('href')).toBe(
      '/bob',
    )
    expect(calls).toEqual(['bob'])
  })

  it('never nests a link in a link, or in a button', async () => {
    for (const tag of ['a', 'button']) {
      const Row = defineComponent({
        render: () => h(tag, { href: '/row' }, [h(PynPerson, { name: 'alice', account: true })]),
      })
      const w = make(Row, {}, profile)
      await nextTick()
      expect(w.findAll('a')).toHaveLength(tag === 'a' ? 1 : 0)
      expect(w.text()).toBe('alice')
    }
  })

  it('checks for an outer link again when it updates', async () => {
    const Wrap = defineComponent({
      props: { outer: Boolean },
      render() {
        const inner = h(PynPerson, { name: 'alice', account: true })
        return this.outer ? h('a', { href: '/row' }, [inner]) : h('span', [inner])
      },
    })
    const w = make(Wrap, { outer: true } as never, profile)
    await nextTick()
    expect(w.findAll('a')).toHaveLength(1)
    await w.setProps({ outer: false } as never)
    await nextTick()
    await nextTick()
    expect(w.find('a[data-person-link]').exists()).toBe(true)
  })
})

describe('names that are not a current account', () => {
  const none = (w: ReturnType<typeof make>) => w.find('a').exists()

  it('stay plain without an identity: history, latest change, activity, audit, contributors source', () => {
    const rev = {
      id: 1,
      path: 'a',
      author: 'alice',
      message: 'm',
      created_at: '2026-10-08T09:00:00Z',
    }
    expect(none(make(PynHistory, { revisions: [rev] }, profile))).toBe(false)
    const entry = { id: 1, at: '2026-10-08T11:00:00Z', actor: 'alice', action: 'checkout' }
    expect(none(make(PynActivity, { entries: [entry] }, profile))).toBe(false)
    const audit = { id: 1, at: '2026-10-08T11:00:00Z', actor: 'alice', action: 'x', detail: '' }
    expect(none(make(PynAudit, { entries: [audit] }, profile))).toBe(false)
    const change = lockedEntry.last_change!
    expect(
      none(make(PynLatestChange, { change: { ...change, author_public: null } }, profile)),
    ).toBe(false)
  })

  it('link with an identity', () => {
    const entry = {
      id: 1,
      at: '2026-10-08T11:00:00Z',
      actor: 'alice',
      action: 'checkout',
      actor_public: aliceIdentity,
    }
    expect(
      make(PynActivity, { entries: [entry] }, profile)
        .find('a')
        .attributes('href'),
    ).toBe('/alice')
    const audit = {
      id: 1,
      at: '2026-10-08T11:00:00Z',
      actor: 'alice',
      action: 'x',
      detail: '',
      actor_public: aliceIdentity,
      actor_current: 'alicia',
    }
    expect(
      make(PynAudit, { entries: [audit] }, profile)
        .find('a')
        .attributes('href'),
    ).toBe('/alicia')
  })

  it('keep the committer plain, and link an author with an identity', () => {
    const w = make(
      PynCommitHeader,
      {
        commit: { ...plainCommit, committer: { ...plainCommit.committer, name: 'carol' } },
        now: new Date('2026-10-09T12:00:00Z'),
      },
      profile,
    )
    expect(w.find('[data-author] a').attributes('href')).toBe('/alice')
    expect(w.find('[data-committer] a').exists()).toBe(false)
    const evil = make(
      PynCommitHeader,
      {
        commit: {
          ...plainCommit,
          author: { ...plainCommit.author, name: '/evil.example' },
          author_public: null,
        },
        now: new Date('2026-10-09T12:00:00Z'),
      },
      profile,
    )
    expect(evil.find('a[href="/evil.example"]').exists()).toBe(false)
    expect(evil.find('[data-author] a').exists()).toBe(false)
  })

  it('keep the dashboard actor and the recorded acting administrator to their identity', () => {
    const entry = {
      id: 1,
      at: '2026-10-08T11:00:00Z',
      actor: 'alice',
      action: 'checkout',
      repo: 'game',
      owner: 'alice',
      acting_admin: 'root',
    }
    const plain = make(PynDashboardActivity, { entries: [entry] }, profile)
    const hrefs = plain.findAll('a').map((a) => a.attributes('href'))
    expect(hrefs).not.toContain('/root')
    expect(hrefs).not.toContain('/alice')
    const rich = make(
      PynDashboardActivity,
      { entries: [{ ...entry, actor_public: aliceIdentity }] },
      profile,
    )
    expect(rich.findAll('a').map((a) => a.attributes('href'))).toContain('/alice')
  })

  it('keep the authors of pull request commits plain, as their identity comes from the written name', () => {
    const commit = {
      id: 'a'.repeat(64),
      message: 'Fix',
      author: aliceIdentity,
      committed_at: '2026-10-08T11:00:00Z',
    }
    const w = make(PynPullCommits, { commits: [commit] }, profile)
    expect(w.find('[data-commit]').text()).toContain(aliceIdentity.display_name)
    expect(w.find('[data-person-link]').exists()).toBe(false)
  })

  it('link only active accounts on the accounts page', () => {
    const account = (user: string, status: string) => ({
      user,
      status,
      admin: false,
      created_at: '2026-10-08T11:00:00Z',
    })
    const accounts = [account('alice', 'active'), account('dave', 'disabled')]
    const w = make(PynAccounts, { accounts, me: 'root' }, profile)
    const hrefs = w.findAll('[data-person-link]').map((a) => a.attributes('href'))
    expect(hrefs).toEqual(['/alice'])
  })

  it('keep the branch author plain', () => {
    const branch = {
      name: 'x',
      updatedAt: '2026-10-08T11:00:00Z',
      updatedBy: { username: 'alice', name: 'Alice' },
    }
    const w = make(PynBranchesPage, { branches: [branch], owner: 'a', repo: 'b' } as never, profile)
    expect(w.find('[data-author] a').exists()).toBe(false)
  })
})

describe('known accounts', () => {
  it('link the administrator in the banner, the lock holder in the editor and the policy notice', () => {
    const banner = make(
      PynAccessSessionBanner,
      {
        sessions: [
          {
            id: 1,
            admin: 'root',
            user: 'alice',
            reason: 'support',
            state: 'active',
            expires_at: '2030-01-01T00:00:00Z',
          },
        ],
      },
      profile,
    )
    expect(banner.find('a').attributes('href')).toBe('/root')
    const notice = make(PynPolicyConflictNotice, { kind: 'lock_held', holder: 'bob' }, profile)
    expect(notice.find('a').attributes('href')).toBe('/bob')
    const editor = make(
      PynFileEditor,
      {
        path: 'a.umap',
        text: 'x',
        lock: { ...lockedEntry.lock!, owner: 'bob' },
        me: 'alice',
        mode: 'exclusive',
        now: new Date('2026-10-08T12:00:00Z'),
        owner: 'o',
        name: 'n',
      },
      profile,
    )
    expect(editor.find('[data-notice="held"] a').attributes('href')).toBe('/bob')
  })

  it('link people in the team list, with the checkbox kept apart from the link for owners', () => {
    const member = teams[0]!.members[0]!
    for (const owner of [false, true]) {
      const team = make(PynTeamDetail, { team: teams[0]!, candidates: [], owner }, profile)
      const rows = team.findAll('[data-member]')
      expect(rows.map((r) => r.find('a').attributes('href'))).toEqual(
        teams[0]!.members.map((m) => `/${m}`),
      )
      if (owner) {
        expect(team.find('[data-member] label').exists()).toBe(false)
        const box = team.find('[data-member] input[type=checkbox]')
        expect(box.attributes('aria-label')).toBe(`Select ${member}`)
        expect(box.element.closest('a')).toBeNull()
      }
    }
  })

  it('do not link teams, and link people, in access rows and members', async () => {
    const rows = [
      { name: 'engine', role: 'write', kind: 'team' as const },
      { name: 'carol', role: 'read', kind: 'person' as const, source: 'direct' as const },
    ]
    const access = make(
      PynAccessPage,
      { rows, count: 2, roles: accessRoles, organization: 'studio' },
      profile,
    )
    await nextTick()
    const hrefs = access.findAll('li a').map((a) => a.attributes('href'))
    expect(hrefs).toEqual(['/carol'])
    const teamsList = make(
      PynMembers,
      { grantees: [{ name: 'engine', role: 'write' }], roles: accessRoles, kind: 'team' },
      profile,
    )
    expect(teamsList.find('a').exists()).toBe(false)
    const people = make(
      PynMembers,
      { grantees: [{ name: 'carol', role: 'read', source: 'direct' }], roles: accessRoles },
      profile,
    )
    expect(people.find('a').attributes('href')).toBe('/carol')
    expect(
      make(PynOrgMembers, { members: orgMembers, self: 'alice', owner: true }, profile)
        .find('a')
        .attributes('href'),
    ).toBe('/alice')
  })

  it('keep invitation lines plain and link the invitee, and keep linked rows to one link', async () => {
    const pending = make(
      PynOrgPendingInvitations,
      {
        invitations: [
          { user: 'dave', role: 'member', invited_by: 'alice', expires_at: '2030-01-01T00:00:00Z' },
        ],
      },
      profile,
    )
    expect(pending.findAll('a').map((a) => a.attributes('href'))).toEqual(['/dave'])
    const attention = make(
      PynAttention,
      { invitations: [{ org: 'studio', role: 'member', invited_by: 'alice' }] },
      profile,
    )
    expect(attention.find('a[href="/alice"]').exists()).toBe(false)

    const href = (r: (typeof directRows)[number]) => ({ ...r, href: `/people/${r.name}` })
    const access = make(
      PynAccessPage,
      { rows: directRows.map(href), count: directRows.length, roles: accessRoles },
      profile,
    )
    await nextTick()
    expect(access.findAll('li a').every((a) => a.attributes('href')?.startsWith('/people/'))).toBe(
      true,
    )
  })
})

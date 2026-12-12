import { mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import { afterEach, describe, expect, it } from 'vitest'
import {
  PynAccessPage,
  PynAttention,
  PynOrgPendingInvitations,
  PynPerson,
  PynTeamDetail,
  personHrefKey,
} from '../src'
import { accessRoles, directRows } from '../src/stories/access-page-data'
import { aliceIdentity } from '../src/stories/person-data'
import { teams } from '../src/stories/org-data'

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
const profile = (u: string) => `/${u}`

describe('PynPerson links', () => {
  it('stays plain text without a builder', () => {
    const w = make(PynPerson, { name: 'alice' })
    expect(w.find('a').exists()).toBe(false)
    expect(w.html()).toBe('alice')
  })

  it('links the name to the provided profile address', () => {
    const w = make(PynPerson, { name: 'alice' }, profile)
    expect(w.find('a').attributes('href')).toBe('/alice')
    expect(w.find('a').text()).toBe('alice')
  })

  it('links the avatar and names of a person with an identity as one link', () => {
    const w = make(PynPerson, { name: 'alice', identity: aliceIdentity }, profile)
    expect(w.findAll('a')).toHaveLength(1)
    expect(w.find('a img, a [data-display]').exists()).toBe(true)
  })

  it('links a renamed account to its current name, and a gone account to nothing', () => {
    expect(
      make(PynPerson, { name: 'alice', current: 'alicia' }, profile).find('a').attributes('href'),
    ).toBe('/alicia')
    expect(make(PynPerson, { name: 'alice', current: null }, profile).find('a').exists()).toBe(
      false,
    )
  })

  it('takes href over the builder, and null or an empty builder answer leaves it plain', () => {
    expect(make(PynPerson, { name: 'a', href: '/x' }, profile).find('a').attributes('href')).toBe(
      '/x',
    )
    expect(make(PynPerson, { name: 'a', href: null }, profile).find('a').exists()).toBe(false)
    expect(
      make(PynPerson, { name: 'a' }, () => undefined)
        .find('a')
        .exists(),
    ).toBe(false)
    expect(make(PynPerson, { name: 'a', href: '/x' }).find('a').attributes('href')).toBe('/x')
  })

  it('never nests a link in a link', async () => {
    const Row = defineComponent({
      render: () => h('a', { href: '/row' }, [h(PynPerson, { name: 'alice' })]),
    })
    const w = make(Row, {}, profile)
    await nextTick()
    expect(w.findAll('a')).toHaveLength(1)
    expect(w.find('a').attributes('href')).toBe('/row')
    expect(w.text()).toBe('alice')
  })
})

describe('names across the components', () => {
  it('links team members and invitation lines, and keeps linked rows to one link', async () => {
    const team = make(PynTeamDetail, { team: teams[0]!, candidates: [] }, profile)
    const names = team.findAll('[data-member] a').map((a) => a.attributes('href'))
    expect(names).toEqual(teams[0]!.members.map((m) => `/${m}`))

    const pending = make(
      PynOrgPendingInvitations,
      {
        invitations: [
          { user: 'dave', role: 'member', invited_by: 'alice', expires_at: '2030-01-01T00:00:00Z' },
        ],
      },
      profile,
    )
    expect(pending.findAll('a').map((a) => a.attributes('href'))).toEqual(['/dave', '/alice'])

    const attention = make(
      PynAttention,
      { invitations: [{ org: 'studio', role: 'member', invited_by: 'alice' }] },
      profile,
    )
    expect(attention.find('[data-invitation] a[href="/alice"]').exists()).toBe(true)

    const href = (r: (typeof directRows)[number]) => ({ ...r, href: `/people/${r.name}` })
    const access = make(
      PynAccessPage,
      { rows: directRows.map(href), count: directRows.length, roles: accessRoles },
      profile,
    )
    await nextTick()
    const links = access.findAll('li a').map((a) => a.attributes('href'))
    expect(links.every((l) => l?.startsWith('/people/'))).toBe(true)
  })
})

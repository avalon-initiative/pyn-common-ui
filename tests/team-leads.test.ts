import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { PynTeamDetail } from '../src'
import { teams } from '../src/stories/org-data'

const team = teams[0]!
const show = (props: Partial<InstanceType<typeof PynTeamDetail>['$props']> = {}) =>
  mount(PynTeamDetail, { props: { team, candidates: [], owner: true, ...props } })

describe('PynTeamDetail team roles', () => {
  it('lists leads first with their role and offers the opposite one', async () => {
    const w = show()
    const rows = w.findAll('[data-member]')
    expect(rows.map((r) => r.find('[data-member-role]').text())).toEqual(['Team lead', 'Member'])
    await rows[1]!.find('[data-set-role]').trigger('click')
    await rows[0]!.find('[data-set-role]').trigger('click')
    expect(w.emitted('setRole')).toEqual([
      ['carol', 'lead'],
      ['bob', 'member'],
    ])
  })

  it('shows roles but no controls to someone who cannot manage members', () => {
    const w = show({ owner: false })
    expect(w.findAll('[data-member-role]')).toHaveLength(2)
    expect(w.find('[data-set-role]').exists()).toBe(false)
    expect(w.find('[data-remove]').exists()).toBe(false)
  })

  it('shows no roles for a server that sends none', () => {
    const w = show({ team: { ...team, member_roles: undefined } })
    expect(w.find('[data-member-role]').exists()).toBe(false)
    expect(w.find('[data-set-role]').exists()).toBe(false)
    expect(w.findAll('[data-remove]')).toHaveLength(2)
  })

  it('says who can add members to an empty team', () => {
    const empty = { ...team, members: [], member_roles: [] }
    expect(show({ team: empty, owner: false }).text()).toContain('organization owner can add')
    expect(show({ team: empty }).text()).toContain('Add an organization member')
  })
})

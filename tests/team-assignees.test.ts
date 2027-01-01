import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { PynIssuePage, PynIssueRow, PynMyWorkList, PynTeamChip } from '../src'
import { issue, issueTeams, teamEvents } from '../src/stories/issue-data'
import { myIssues, myTeamIssues } from '../src/stories/my-work-data'

const art = issueTeams[0]!

afterEach(() => {
  document.body.innerHTML = ''
})

describe('team assignees', () => {
  const page = (more: Record<string, unknown> = {}) =>
    mount(PynIssuePage, {
      props: { issue, owner: 'acme', name: 'castle-quest', ...more },
      attachTo: document.body,
    })

  it('names a team as a team, linked when it has a page', () => {
    const w = mount(PynTeamChip, { props: { name: 'Art', href: '/team' } })
    expect(w.text()).toBe('Team: Art')
    expect(w.attributes('href')).toBe('/team')
  })

  it('shows assigned teams apart from people', () => {
    const w = page({ issue: { ...issue, assignees: [], teamAssignees: [art] } })
    const section = w.find('[data-section="assignees"]')
    expect(section.find('[data-team-assignees]').text()).toContain('Art')
    expect(section.text()).not.toContain('No one assigned')
  })

  it('assigns and unassigns a team from the assignee menu', async () => {
    const w = page({
      issue: { ...issue, teamAssignees: [art] },
      canAssign: true,
      teamCandidates: issueTeams,
    })
    await w.find('[aria-label="Edit assignees"]').trigger('click')
    const items = w.findAll('[role="menuitemcheckbox"]')
    const team = (slug: string) => items.find((i) => i.text().endsWith(`(team ${slug})`))!
    expect(team('art').attributes('aria-checked')).toBe('true')
    await team('art').trigger('click')
    await team('level-design').trigger('click')
    expect(w.emitted('unassignTeam')).toEqual([['art']])
    expect(w.emitted('assignTeam')).toEqual([['level-design']])
    expect(w.emitted('assign')).toBeUndefined()
    await w.find('input[type="search"]').setValue('level')
    expect(w.findAll('[role="menuitemcheckbox"]')).toHaveLength(1)
    expect(w.find('[role="status"]').text()).toContain('1 team listed')
  })

  it('reports team events by slug', () => {
    const w = page({ timeline: teamEvents })
    expect(w.find('li[data-kind="team_assigned"]').text()).toContain('assigned the art team')
    expect(w.find('li[data-kind="team_unassigned"]').text()).toContain('unassigned the art team')
  })

  it('lists the teams of a row, counting those that do not fit', () => {
    const w = mount(PynIssueRow, { props: { issue: { ...issue, teamAssignees: issueTeams } } })
    const teams = w.find('[data-team-assignees]')
    expect(teams.findAll('[data-team]')).toHaveLength(2)
    expect(teams.text()).toContain('+1')
    expect(teams.text()).toContain('Tools and Pipeline Engineering')
  })

  it('groups the issues of your teams under their own heading', async () => {
    const w = mount(PynMyWorkList, {
      props: { kind: 'issues', items: myIssues, total: 3 },
    })
    expect(w.find('[data-team-group]').exists()).toBe(false)
    await w.setProps({ teamItems: myTeamIssues, teamTotal: 7, teamHasMore: true })
    const group = w.find('[data-team-group]')
    expect(group.find('h2').text()).toBe('Assigned to My Teams 7')
    expect(group.findAll('[data-issue]')).toHaveLength(2)
    await group.find('[data-load-more] button').trigger('click')
    expect(w.emitted('moreTeams')).toHaveLength(1)
    expect(w.emitted('more')).toBeUndefined()
    await w.setProps({ teamError: 'List failed.' })
    await group.find('button').trigger('click')
    expect(w.emitted('retryTeams')).toHaveLength(1)
  })
})

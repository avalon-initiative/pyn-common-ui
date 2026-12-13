import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { PynDashboardActivity, activityAction, activityDetail, filterActivity } from '../src'
import { now, repoActivity } from '../src/stories/dashboard-data'

const entry = (action: string, detail: string, actor: string | null = 'harper') => ({
  ...repoActivity[0]!,
  actor,
  action,
  detail,
  path: null,
})

describe('activity sentences', () => {
  it.each([
    ['member_added', 'harper added as admin (creator)', 'created this repository'],
    ['member_added', 'bob added as write', 'added bob as write'],
    ['member_added', 'harper registered as read', 'joined as read'],
    ['role_changed', 'bob: write -> admin', "changed bob's role from write to admin"],
    ['role_changed', 'harper: admin -> write', 'changed their own role from admin to write'],
    [
      'role_permissions_changed',
      'write: added [tag], removed []',
      "changed the write role's permissions: added tag",
    ],
    ['team_access_set', 'team art added as write', 'gave team art write access'],
    ['team_access_set', 'team art: read -> write', "changed team art's access from read to write"],
    ['team_access_removed', 'team art removed (was write)', "removed team art's write access"],
    [
      'team_access_removed',
      'team art removed with the team (was read)',
      'deleted team art, which had read access',
    ],
    ['base_role_changed', 'base role: none -> read', 'changed the base role from none to read'],
    [
      'base_role_changed',
      'base role: none -> read (organization default)',
      'set the base role to read, the organization default',
    ],
    ['repo_created', 'forked acme/locks to bob/locks (private)', 'forked acme/locks'],
    ['repo_created', 'created acme/x (public, lease 8h)', 'created this repository'],
  ])('reads %s "%s" as one phrase', (action, detail, phrase) => {
    expect(activityAction(entry(action, detail))).toBe(phrase)
    expect(activityDetail(entry(action, detail))).toBe('')
  })

  it('words pull request actions and never shows an underscore name', () => {
    expect(activityAction(entry('pull_opened', '#3 Title'))).toBe('opened pull request')
    expect(activityDetail(entry('pull_opened', '#3 Title'))).toBe('#3 Title')
    expect(activityAction(entry('pull_merged', '#3 Title'))).toBe('merged pull request')
    expect(activityAction(entry('some_new_thing', ''))).toBe('some new thing')
  })

  it('separates an access detail it does not know, and keeps other details', () => {
    expect(activityAction(entry('role_changed', 'something new'))).toBe('changed a role:')
    expect(activityDetail(entry('role_changed', 'something new'))).toBe('something new')
    expect(activityAction(entry('tag_created', 'v1 at abc'))).toBe('created tag')
    expect(activityDetail(entry('tag_created', 'v1 at abc'))).toBe('v1 at abc')
  })

  it('capitalises without an actor and filters on the phrase', () => {
    const nameless = entry('member_added', 'bob added as write', null)
    expect(activityAction(nameless)).toBe('Added bob as write')
    expect(filterActivity([nameless], 'added bob')).toHaveLength(1)
  })

  it('shows the row once, without the raw detail', () => {
    const w = mount(PynDashboardActivity, {
      props: { entries: [entry('member_added', 'harper added as admin (creator)')], now },
    })
    const text = w.find('[data-activity]').text().replace(/\s+/g, ' ')
    expect(text).toContain('harper created this repository')
    expect(text).not.toContain('(creator)')
  })
})

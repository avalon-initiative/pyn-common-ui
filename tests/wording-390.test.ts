import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import {
  PynAccessSessionList,
  PynPasswordForm,
  PynProfileForm,
  PynRepoForm,
  orgAuditLabel,
} from '../src'

describe('wording and formatting', () => {
  it('words an organization action that has no fixed label', () => {
    expect(orgAuditLabel('team_access_set')).toBe('Team access set')
  })

  it('leaves the access sessions heading to the page header when the title is empty', () => {
    expect(
      mount(PynAccessSessionList, { props: { sessions: [] } })
        .find('h2')
        .text(),
    ).toBe('Access Sessions')
    expect(
      mount(PynAccessSessionList, { props: { sessions: [], title: '' } })
        .find('h2')
        .exists(),
    ).toBe(false)
  })

  it('titles the password page by what the form does', () => {
    expect(mount(PynPasswordForm).find('h2').text()).toBe('Change Password')
    expect(
      mount(PynPasswordForm, { props: { hasPassword: false } })
        .find('h2')
        .text(),
    ).toBe('Set a Password')
  })

  it('titles the profile page and names each visibility switch apart from its field', () => {
    const w = mount(PynProfileForm, { props: { profile: {}, visibility: {} } })
    expect(w.find('h2').text()).toBe('Profile')
    const names = w.findAll('label').map((l) => l.text().split('\n')[0].trim())
    expect(names).toContain('Show bio')
    expect(new Set(names).size).toBe(names.length)
  })

  it('title-cases the visibility options', () => {
    const w = mount(PynRepoForm, { props: { owner: 'alice' } })
    const options = w.findAll('select option').map((o) => o.text())
    expect(options).toEqual(expect.arrayContaining(['Private', 'Public']))
    expect(options).not.toContain('private')
  })
})

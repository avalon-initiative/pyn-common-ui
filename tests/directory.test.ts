import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import {
  PynContactCard,
  PynContactForm,
  PynDirectory,
  PynDirectoryTeam,
  chatHref,
  mailtoHref,
  telHref,
} from '../src'
import {
  directoryCard,
  directoryPeople,
  directoryTeam,
  directoryTeams,
  teamHref,
} from '../src/stories/directory-data'

const props = { people: directoryPeople, teams: directoryTeams, teamHref }

describe('contact links', () => {
  it('encodes addresses and refuses values that are not one', () => {
    expect(mailtoHref('a+b@example.com')).toBe('mailto:a%2Bb@example.com')
    expect(mailtoHref('a"<b>@example.com')).toBe('mailto:a%22%3Cb%3E@example.com')
    expect(mailtoHref('a?cc=x@example.com')).toBeUndefined()
    expect(mailtoHref('a@example.com?body=x')).toBeUndefined()
    expect(telHref('+1 (555) 010-0199')).toBe('tel:+15550100199')
    expect(telHref('555 ext 2')).toBeUndefined()
    expect(telHref('+44 (0) 20 7946')).toBeUndefined()
    expect(chatHref('https://chat.example/a')).toBe('https://chat.example/a')
    expect(chatHref('javascript:alert(1)')).toBeUndefined()
    expect(chatHref('@alice')).toBeUndefined()
  })
})

describe('PynDirectory', () => {
  it('searches, pages and opens people on each tab', async () => {
    const w = mount(PynDirectory, { props: { ...props, hasMore: true } })
    await w.find('[data-person] button').trigger('click')
    expect(w.emitted('person')?.[0]).toEqual(['alice'])
    await w.find('[data-search="people"] input').setValue(' al ')
    await w.find('[data-search="people"]').trigger('submit')
    expect(w.emitted('search')?.[0]).toEqual(['al', 'people'])
    await w.find('[data-load-more] button').trigger('click')
    expect(w.emitted('more')?.[0]).toEqual(['people'])
    await w.setProps({ tab: 'teams' })
    expect(w.find('[data-team] a').attributes('href')).toBe('#team-art')
    await w.find('[data-lead]').trigger('click')
    expect(w.emitted('person')?.[1]).toEqual(['alice'])
    await w.find('[data-search="teams"]').trigger('submit')
    expect(w.emitted('search')?.[1]).toEqual(['', 'teams'])
  })
})

describe('PynDirectoryTeam', () => {
  it('lists leads first and opens a member', async () => {
    const team = { ...directoryTeam, members: [...directoryTeam.members].reverse() }
    const w = mount(PynDirectoryTeam, { props: { team } })
    const rows = w.findAll('[data-member]')
    expect(rows[0]!.text()).toContain('Team Lead')
    expect(rows[0]!.text()).toContain('alice')
    await rows[0]!.find('button').trigger('click')
    expect(w.emitted('person')?.[0]).toEqual(['alice'])
  })
})

describe('PynContactCard', () => {
  const card = (contact: object) => ({ ...directoryCard, contact })

  it('links only safe values and shows markup as text', () => {
    const w = mount(PynContactCard, {
      props: {
        open: true,
        teamHref,
        card: card({ email: 'a@example.com', chat: 'javascript:<img src=x>' }),
      },
    })
    expect(w.find('[data-contact="email"] a').attributes('href')).toBe('mailto:a@example.com')
    expect(w.find('[data-contact="chat"] a').exists()).toBe(false)
    expect(w.find('[data-contact="chat"]').text()).toContain('javascript:<img src=x>')
    expect(w.find('[data-contact="phone"]').exists()).toBe(false)
    expect(w.find('[data-team] a').attributes('href')).toBe('#team-art')
  })

  it('says when there are no details', () => {
    const w = mount(PynContactCard, { props: { open: true, teamHref, card: card({}) } })
    expect(w.text()).toContain('No contact details added.')
  })
  it('shows nothing of the last person while the next loads or fails', async () => {
    const w = mount(PynContactCard, { props: { open: true, teamHref, card: card({}) } })
    const name = card({}).identity.user
    await w.setProps({ loading: true })
    expect(w.text()).not.toContain(name)
    await w.setProps({ loading: false, error: 'Not found.' })
    expect(w.text()).not.toContain(name)
    expect(w.text()).toContain('Not found.')
  })
})

describe('PynContactForm', () => {
  it('says who sees the details and saves all three, blanks as null', async () => {
    const w = mount(PynContactForm, { props: { contact: directoryCard.contact } })
    expect(w.find('[data-audience]').text()).toContain('members of the organizations')
    await w.find('input[type="email"]').setValue('not an address')
    await w.find('form').trigger('submit')
    expect(w.emitted('save')).toBeUndefined()
    await w.find('input[type="email"]').setValue('  ')
    await w.find('input[type="tel"]').setValue(' 555 0100 ')
    await w.find('form').trigger('submit')
    expect(w.emitted('save')?.[0]).toEqual([
      { email: null, phone: '555 0100', chat: '@alice:studio' },
    ])
  })
})

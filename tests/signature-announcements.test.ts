import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import {
  PynAdminAnnouncements,
  PynAnnouncement,
  PynDashboardNotices,
  PynLatestChange,
  PynPullCommits,
  PynSignatureBadge,
  PynTree,
  announcementBodyProblem,
  announcementExpiryProblem,
  announcementLinkProblem,
  announcementTitleProblem,
  expiryFields,
  expiryHours,
  expiryText,
  hoursLeft,
  renderMarkdown,
  unverifiedReason,
} from '../src'
import { announcement, announcements, now } from '../src/stories/dashboard-data'
import { pullCommits } from '../src/stories/pull-request-data'
import {
  unknownKeySignature,
  unsignedSignature,
  verifiedSignature,
} from '../src/stories/signature-data'

afterEach(() => {
  document.body.innerHTML = ''
})

const change = {
  id: 7,
  path: 'a.txt',
  author: 'alice',
  message: 'Edit',
  created_at: '2026-10-08T10:00:00Z',
}

describe('PynSignatureBadge', () => {
  it('renders nothing for unsigned, null or a missing value', () => {
    for (const verification of [unsignedSignature, null, undefined])
      expect(mount(PynSignatureBadge, { props: { verification } }).find('button').exists()).toBe(
        false,
      )
  })

  it('opens a labelled popover with the signer and key, and Escape returns focus', async () => {
    const w = mount(PynSignatureBadge, {
      props: { verification: verifiedSignature },
      attachTo: document.body,
    })
    const button = w.find('button')
    expect(button.text()).toBe('Verified')
    expect(button.attributes('aria-label')).toBe('Verified signature, show details')
    expect(button.attributes('aria-expanded')).toBe('false')
    await button.trigger('click')
    const panel = w.find('[role="dialog"]')
    expect(button.attributes('aria-expanded')).toBe('true')
    expect(button.attributes('aria-controls')).toBe(panel.attributes('id'))
    const title = document.getElementById(panel.attributes('aria-labelledby')!)
    expect(title?.textContent).toContain('Verified signature')
    expect(panel.text()).toContain('alice')
    expect(panel.text()).toContain(verifiedSignature.key_fingerprint)
    expect(document.activeElement).toBe(panel.element)
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await w.vm.$nextTick()
    expect(w.find('[role="dialog"]').exists()).toBe(false)
    expect(document.activeElement).toBe(button.element)
  })

  it('explains an unverified signature and closes on an outside click', async () => {
    const w = mount(PynSignatureBadge, {
      props: { verification: unknownKeySignature },
      attachTo: document.body,
    })
    expect(w.find('button').text()).toBe('Unverified')
    await w.find('button').trigger('click')
    expect(w.find('[role="dialog"]').text()).toContain(unverifiedReason('unknown_key'))
    document.body.click()
    await w.vm.$nextTick()
    expect(w.find('[role="dialog"]').exists()).toBe(false)
  })

  it('has a fallback reason', () => {
    expect(unverifiedReason()).toBe('The signature could not be verified.')
    expect(unverifiedReason('email_mismatch')).toContain('email')
  })
})

describe('signature badge in the commit and file views', () => {
  it('shows in the latest change row only when the revision carries one', () => {
    const signed = mount(PynLatestChange, {
      props: { change: { ...change, verification: verifiedSignature } },
    })
    expect(signed.find('[data-signature="verified"]').exists()).toBe(true)
    expect(mount(PynLatestChange, { props: { change } }).find('[data-signature]').exists()).toBe(
      false,
    )
  })

  it('shows in tree rows and the header from the last change', () => {
    const entry = (name: string, verification?: typeof verifiedSignature) => ({
      name,
      path: name,
      kind: 'file' as const,
      mode: 'shared' as const,
      last_change: { ...change, path: name, verification },
    })
    const w = mount(PynTree, {
      props: {
        owner: 'o',
        name: 'n',
        entries: [entry('a', unknownKeySignature), entry('b')],
      },
    })
    const badges = w.findAll('tbody [data-signature]')
    expect(badges).toHaveLength(1)
    expect(badges[0]!.attributes('data-signature')).toBe('unverified')
    expect(w.findAll('[data-signature]')).toHaveLength(2)
  })

  it('shows in pull request commits', () => {
    const commits = pullCommits.map((c, i) =>
      i === 0 ? { ...c, verification: verifiedSignature } : c,
    )
    const w = mount(PynPullCommits, { props: { commits, now } })
    expect(w.findAll('[data-signature]')).toHaveLength(1)
  })
})

describe('PynAdminAnnouncements', () => {
  it('lists announcements and emits remove', async () => {
    const w = mount(PynAdminAnnouncements, { props: { announcements, now } })
    const rows = w.findAll('[data-announcement]')
    expect(rows).toHaveLength(announcements.length)
    expect(rows[0]!.find('a').attributes('href')).toBe(announcements[0]!.link)
    expect(rows[1]!.find('a').exists()).toBe(false)
    await rows[1]!.find('[data-remove]').trigger('click')
    expect(w.emitted('remove')![0]).toEqual([announcements[1]])
    expect(rows[1]!.find('[data-remove]').attributes('aria-label')).toContain(
      announcements[1]!.title,
    )
  })

  it('opens the add form on demand, validates, and emits a trimmed request', async () => {
    const w = mount(PynAdminAnnouncements, {
      props: { announcements: [] },
      attachTo: document.body,
    })
    expect(w.text()).toContain('No announcements')
    await w.find('button').trigger('click')
    expect(w.emitted('update:adding')![0]).toEqual([true])
    await w.setProps({ adding: true })
    await w.find('form').trigger('submit')
    expect(w.text()).toContain('Enter a title.')
    expect(w.emitted('add')).toBeUndefined()
    const [title, link] = w.findAll('input')
    await title!.setValue('  Upgrade tonight  ')
    await link!.setValue('ftp://x')
    await w.find('form').trigger('submit')
    expect(w.text()).toContain('Use an http:// or https:// address.')
    expect(link!.attributes('aria-invalid')).toBe('true')
    await link!.setValue('')
    await w.find('form').trigger('submit')
    expect(w.emitted('add')![0]).toEqual([{ title: 'Upgrade tonight', link: null }])
    await w
      .findAll('button')
      .find((b) => b.text() === 'Cancel')!
      .trigger('click')
    expect(w.emitted('cancel')).toHaveLength(1)
  })

  it('marks expired rows and shows each expiry, or Never', () => {
    const w = mount(PynAdminAnnouncements, { props: { announcements, now } })
    const rows = w.findAll('[data-announcement]')
    expect(rows[0]!.find('[data-expiry]').text()).toMatch(/^Expires Oct 1[01] 2026/)
    expect(rows[0]!.find('[data-expired-label]').exists()).toBe(false)
    expect(rows[1]!.find('[data-expiry]').text()).toBe('Never expires')
    expect(rows[2]!.find('[data-expired-label]').text()).toBe('Expired')
    expect(rows[2]!.attributes('data-expired')).toBe('true')
    expect(rows[2]!.find('[data-expiry]').text()).toMatch(/^Expired /)
    const old = mount(PynAdminAnnouncements, {
      props: { announcements: [{ ...announcements[1]!, expires_at: undefined }] },
    })
    expect(old.find('[data-expiry]').exists()).toBe(false)
  })

  it('links titles to the announcement page when given one', () => {
    const w = mount(PynAdminAnnouncements, {
      props: { announcements, announcementHref: (a) => `/_/announcements/${a.id}` },
    })
    const titles = w.findAll('[data-announcement-title]')
    expect(titles).toHaveLength(3)
    expect(titles[1]!.attributes('href')).toBe('/_/announcements/2')
  })

  it('sends a body, leaves out the 7-day default and sends null for never', async () => {
    const w = mount(PynAdminAnnouncements, { props: { announcements: [], adding: true } })
    expect((w.find('[data-expiry-amount]').element as HTMLInputElement).value).toBe('7')
    expect((w.find('[data-expiry-unit]').element as HTMLSelectElement).value).toBe('days')
    await w.findAll('input')[0]!.setValue('Upgrade')
    await w.find('textarea').setValue('**Soon**')
    await w.find('form').trigger('submit')
    expect(w.emitted('add')![0]).toEqual([{ title: 'Upgrade', body: '**Soon**', link: null }])
    await w.find('[data-expiry-amount]').setValue('12')
    await w.find('[data-expiry-unit]').setValue('hours')
    await w.find('form').trigger('submit')
    expect(w.emitted('add')![1]![0]).toMatchObject({ expires_in_hours: 12 })
    await w.find('[data-never] input, input[role=switch]').setValue(true)
    expect(w.find('[data-expiry-amount]').attributes('disabled')).toBeDefined()
    await w.find('form').trigger('submit')
    expect(w.emitted('add')![2]![0]).toMatchObject({ expires_in_hours: null })
    expect('expires_in_hours' in (w.emitted('add')![0]![0] as object)).toBe(false)
  })

  it('refuses an expiry out of range', async () => {
    const w = mount(PynAdminAnnouncements, { props: { announcements: [], adding: true } })
    await w.findAll('input')[0]!.setValue('Upgrade')
    await w.find('[data-expiry-amount]').setValue('366')
    await w.find('form').trigger('submit')
    expect(w.emitted('add')).toBeUndefined()
    expect(w.text()).toContain('1 to 365')
    expect(w.find('[data-expiry-amount]').attributes('aria-invalid')).toBe('true')
  })

  it('Edit emits edit; the form pre-fills and sends only what changed', async () => {
    const w = mount(PynAdminAnnouncements, { props: { announcements, now } })
    await w.findAll('[data-announcement]')[0]!.find('[data-edit]').trigger('click')
    expect(w.emitted('edit')![0]).toEqual([announcements[0]])
    await w.setProps({ editing: announcement })
    expect(w.text()).toContain('Edit announcement')
    const [title, link] = w.findAll('input')
    expect((title!.element as HTMLInputElement).value).toBe(announcement.title)
    expect((link!.element as HTMLInputElement).value).toBe(announcement.link)
    expect((w.find('textarea').element as HTMLTextAreaElement).value).toBe(announcement.body)
    // 67 hours are left of the fixture's expiry at `now`.
    expect((w.find('[data-expiry-amount]').element as HTMLInputElement).value).toBe('67')
    expect(w.find('[data-expiry-note]').text()).toContain('Changing this sets a new expiry')
    await w.find('form').trigger('submit')
    expect(w.emitted('update')![0]).toEqual([announcement, {}])
    await title!.setValue('Maintenance moved')
    await link!.setValue('')
    await w.find('textarea').setValue('  ')
    await w.find('[data-expiry-amount]').setValue('48')
    await w.find('form').trigger('submit')
    expect(w.emitted('update')![1]).toEqual([
      announcement,
      { title: 'Maintenance moved', body: null, link: null, expires_in_hours: 48 },
    ])
    await w
      .findAll('button')
      .find((b) => b.text() === 'Cancel')!
      .trigger('click')
    expect(w.emitted('update:editing')!.at(-1)).toEqual([null])
  })

  it('edits a never-expiring announcement with the switch on, and offers to revive an expired one', async () => {
    const never = mount(PynAdminAnnouncements, {
      props: { announcements, editing: announcements[1] },
    })
    expect((never.find('input[role=switch]').element as HTMLInputElement).checked).toBe(true)
    await never.find('input[role=switch]').setValue(false)
    await never.find('form').trigger('submit')
    expect(never.emitted('update')![0]![1]).toEqual({ expires_in_hours: 168 })
    const expired = mount(PynAdminAnnouncements, {
      props: { announcements, editing: announcements[2], now },
    })
    expect(expired.find('[data-expiry-note]').text()).toContain('show it again')
    expect((expired.find('[data-expiry-amount]').element as HTMLInputElement).value).toBe('7')
  })

  it('offers Load more when there are further pages', async () => {
    const w = mount(PynAdminAnnouncements, { props: { announcements, hasMore: true } })
    await w
      .findAll('button')
      .find((b) => b.text() === 'Load more')!
      .trigger('click')
    expect(w.emitted('more')).toHaveLength(1)
  })
})

describe('announcement validation', () => {
  it('checks the title', () => {
    expect(announcementTitleProblem('  ')).toBe('Enter a title.')
    expect(announcementTitleProblem('x'.repeat(201))).toContain('200')
    expect(announcementTitleProblem('a\nb')).toContain('control')
    expect(announcementTitleProblem(' ok ')).toBeNull()
  })

  it('checks the link', () => {
    expect(announcementLinkProblem('')).toBeNull()
    expect(announcementLinkProblem('https://example.com/a')).toBeNull()
    expect(announcementLinkProblem('javascript:alert(1)')).not.toBeNull()
    expect(announcementLinkProblem('not a url')).not.toBeNull()
    expect(announcementLinkProblem(`https://e.com/${'a'.repeat(200)}`)).toContain('200')
  })
})

describe('announcement body and expiry', () => {
  it('checks the body', () => {
    expect(announcementBodyProblem('')).toBeNull()
    expect(announcementBodyProblem('a\n\tb')).toBeNull()
    expect(announcementBodyProblem('a\u0007')).toContain('control')
    expect(announcementBodyProblem('é'.repeat(32769))).toContain('65536')
  })

  it('converts and checks expiry amounts', () => {
    expect(expiryHours(7, 'days')).toBe(168)
    expect(expiryHours('12', 'hours')).toBe(12)
    expect(expiryHours('', 'hours')).toBeNull()
    expect(expiryHours(1.5, 'hours')).toBeNull()
    expect(expiryHours(366, 'days')).toBeNull()
    expect(expiryHours(8760, 'hours')).toBe(8760)
    expect(announcementExpiryProblem(0, 'hours')).toContain('1 to 8760')
    expect(expiryFields(168)).toEqual({ amount: 7, unit: 'days' })
    expect(expiryFields(5)).toEqual({ amount: 5, unit: 'hours' })
    expect(hoursLeft('2026-10-08T13:30:00Z', now)).toBe(2)
    expect(hoursLeft('2026-10-01T00:00:00Z', now)).toBe(1)
  })

  it('describes the expiry', () => {
    expect(expiryText({ expires_at: null })).toBe('Never expires')
    expect(expiryText({})).toBe('')
    expect(expiryText({ expires_at: '2026-10-11T07:00:00Z', expired: true })).toMatch(/^Expired /)
    expect(expiryText({ expires_at: '2026-10-11T07:00:00Z' })).toMatch(/^Expires /)
  })
})

describe('PynAnnouncement', () => {
  it('shows the title, poster, expiry, Markdown body and link', () => {
    const w = mount(PynAnnouncement, { props: { announcement, now, backHref: '/' } })
    expect(w.find('h1').text()).toBe(announcement.title)
    expect(w.text()).toContain('Posted by root')
    expect(w.text()).toContain('5 hours ago')
    expect(w.find('[data-expiry]').text()).toMatch(/^Expires /)
    expect(w.find('[data-markdown] strong').text()).toBe('twenty minutes')
    expect(w.find('[data-markdown] li').exists()).toBe(true)
    const link = w.find('[data-announcement-link]')
    expect(link.attributes('href')).toBe(announcement.link)
    expect(link.attributes('rel')).toBe('noopener noreferrer')
    expect(w.find('[data-expired]').exists()).toBe(false)
  })

  it('marks an expired one and leaves out what is missing', async () => {
    const w = mount(PynAnnouncement, { props: { announcement: announcements[2], now } })
    expect(w.find('[data-expired]').text()).toBe('Expired')
    expect(w.find('[data-markdown]').exists()).toBe(false)
    await w.setProps({ announcement: announcements[1] })
    expect(w.find('[data-expiry]').exists()).toBe(false)
    expect(w.find('[data-announcement-link]').exists()).toBe(false)
  })

  it('shows loading and errors, and emits back', async () => {
    expect(
      mount(PynAnnouncement, { props: { loading: true } })
        .find('[role=status]')
        .exists(),
    ).toBe(true)
    const w = mount(PynAnnouncement, { props: { error: 'Not found.', backHref: '/' } })
    expect(w.find('[role=alert]').text()).toContain('Not found.')
    await w.find('a').trigger('click')
    expect(w.emitted('back')).toHaveLength(1)
  })
})

describe('renderMarkdown without a repository', () => {
  it('leaves relative links as written and turns relative images into text', () => {
    const html = renderMarkdown('[a](docs/x.md) ![pic](p.png) [b](https://e.com)', null, '')
    expect(html).toContain('href="docs/x.md"')
    expect(html).not.toContain('<img')
    expect(html).toContain('target="_blank"')
  })
})

describe('announcement links that are not http or https', () => {
  const bad = { ...announcement, link: 'javascript:alert(1)' }

  it.each([
    ['PynAnnouncement', PynAnnouncement, { announcement: bad, now }],
    ['PynDashboardNotices', PynDashboardNotices, { announcements: [bad], now }],
    ['PynAdminAnnouncements', PynAdminAnnouncements, { announcements: [bad], now }],
  ])('%s renders no anchor for one and keeps the title', (_, component, props) => {
    const w = mount(component as never, { props: props as never })
    expect(w.findAll('a').filter((a) => a.attributes('href')?.startsWith('javascript'))).toEqual([])
    expect(w.text()).toContain(bad.title)
  })
})

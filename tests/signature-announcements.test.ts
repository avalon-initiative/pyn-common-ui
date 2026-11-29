import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import {
  PynAdminAnnouncements,
  PynLatestChange,
  PynPullCommits,
  PynSignatureBadge,
  PynTree,
  announcementLinkProblem,
  announcementTitleProblem,
  unverifiedReason,
} from '../src'
import { announcements, now } from '../src/stories/dashboard-data'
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
    await rows[1]!.find('button').trigger('click')
    expect(w.emitted('remove')![0]).toEqual([announcements[1]])
    expect(rows[1]!.find('button').attributes('aria-label')).toContain(announcements[1]!.title)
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

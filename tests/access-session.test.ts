import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import PynAccessSessionBanner from '../src/components/PynAccessSessionBanner.vue'
import PynAccessSessionHistory from '../src/components/PynAccessSessionHistory.vue'
import PynAccessSessionList from '../src/components/PynAccessSessionList.vue'
import PynAccessSessionStartForm from '../src/components/PynAccessSessionStartForm.vue'
import PynAccessSessionEnded from '../src/components/PynAccessSessionEnded.vue'
import PynAccessSessionStartDialog from '../src/components/PynAccessSessionStartDialog.vue'
import PynActingAsBanner from '../src/components/PynActingAsBanner.vue'
import PynTopBar from '../src/components/PynTopBar.vue'
import { activeAccessSession, accessSessions } from '../src/stories/access-session-data'

describe('PynAccessSessionBanner', () => {
  it('renders nothing when no session is active', () => {
    const w = mount(PynAccessSessionBanner, { props: { sessions: accessSessions.slice(1) } })
    expect(w.html()).toBe('<!--v-if-->')
  })

  it('names the administrator, the reason as text, the notes and the end, with no dismiss', () => {
    const w = mount(PynAccessSessionBanner, { props: { sessions: accessSessions } })
    expect(w.attributes('role')).toBe('status')
    expect(w.text()).toContain('root')
    expect(w.text()).toContain('Support request')
    expect(w.text()).not.toContain('support_request')
    expect(w.text()).toContain('Ticket 4412')
    expect(w.text()).toContain('Nov 20 2026')
    expect(w.find('button').exists()).toBe(false)
  })
})

describe('PynAccessSessionHistory', () => {
  it('says plainly when nobody has acted', () => {
    const w = mount(PynAccessSessionHistory, { props: { sessions: [] } })
    expect(w.text()).toContain('No administrator has acted as this account')
  })

  it('lists newest first with state, notes, routes and a refused marker', () => {
    const w = mount(PynAccessSessionHistory, {
      props: { sessions: [...accessSessions].reverse() },
    })
    const items = w.findAll('li')
    expect(items).toHaveLength(3)
    expect(items[0].find('table').attributes('aria-label')).toBe('Routes called')
    expect(items[0].text()).toContain('Active')
    expect(items[1].text()).toContain('Ended by an administrator')
    expect(items[2].text()).toContain('Expired')
    expect(items[0].text()).toContain('Ticket 4412')
    expect(items[0].text()).toContain('2 routes called')
    expect(items[0].text()).toContain('/v1/repos/{owner}/{name}/files')
    expect(items[0].text()).toContain('alice/game')
    expect(items[0].findAll('tbody tr')[1].text()).toContain('Refused')
    expect(items[0].findAll('tbody tr')[0].text()).not.toContain('Refused')
    expect(items[1].text()).toContain('No routes called')
  })
})

describe('PynAccessSessionStartForm', () => {
  it('requires notes for other and shows the problem inline', async () => {
    const w = mount(PynAccessSessionStartForm, { props: { user: 'alice' } })
    await w.find('select').setValue('other')
    await w.find('form').trigger('submit')
    expect(w.find('[role="alert"]').text()).toContain('Notes are required')
    expect(w.emitted('submit')).toBeUndefined()
  })

  it('requires a reason', async () => {
    const w = mount(PynAccessSessionStartForm, { props: { user: 'alice' } })
    await w.find('form').trigger('submit')
    expect(w.find('[role="alert"]').text()).toContain('Choose a reason')
  })

  it('emits the reason and trimmed notes, and caps notes with a counter', async () => {
    const w = mount(PynAccessSessionStartForm, { props: { user: 'alice' } })
    await w.find('select').setValue('support_request')
    await w.find('textarea').setValue('  ticket 1  ')
    expect(w.find('textarea').attributes('maxlength')).toBe('500')
    expect(w.text()).toContain('12 / 500')
    await w.find('form').trigger('submit')
    expect(w.emitted('submit')).toEqual([[{ reason: 'support_request', notes: 'ticket 1' }]])
  })

  it('omits empty notes, disables while busy and shows the error', async () => {
    const w = mount(PynAccessSessionStartForm, {
      props: { user: 'alice', busy: true, error: 'refused' },
    })
    expect(w.find('button[type="submit"]').attributes('disabled')).toBeDefined()
    expect(w.text()).toContain('refused')
    await w.find('select').setValue('legal_request')
    await w.find('form').trigger('submit')
    expect(w.emitted('submit')).toEqual([[{ reason: 'legal_request' }]])
  })
})

describe('PynAccessSessionList', () => {
  it('offers End only for an active session, after a confirm step', async () => {
    const w = mount(PynAccessSessionList, { props: { sessions: accessSessions } })
    const ends = w.findAll('button').filter((b) => b.text() === 'End')
    expect(ends).toHaveLength(1)
    await ends[0].trigger('click')
    expect(w.emitted('end')).toBeUndefined()
    await w.find('form').trigger('submit')
    expect(w.emitted('end')).toEqual([['s3']])
  })

  it('cancelling the confirm emits nothing', async () => {
    const w = mount(PynAccessSessionList, { props: { sessions: accessSessions } })
    await w
      .findAll('button')
      .filter((b) => b.text() === 'End')[0]
      .trigger('click')
    await w
      .findAll('button')
      .filter((b) => b.text() === 'Cancel')[0]
      .trigger('click')
    expect(w.emitted('end')).toBeUndefined()
    expect(w.find('form').exists()).toBe(false)
  })

  it('shows an empty state and an error', () => {
    const w = mount(PynAccessSessionList, { props: { sessions: [], error: 'boom' } })
    expect(w.text()).toContain('No administrator has acted as any account')
    expect(w.find('[role="alert"]').text()).toBe('boom')
  })
})

describe('PynAccessSessionStartDialog', () => {
  it('titles the dialog, submits the form and closes on Cancel', async () => {
    const w = mount(PynAccessSessionStartDialog, { props: { open: true, user: 'alice' } })
    expect(w.find('[role="dialog"]').text()).toContain('Act as alice')
    expect(w.findAll('h2')).toHaveLength(1)
    await w.find('select').setValue('support_request')
    await w.find('form').trigger('submit')
    expect(w.emitted('submit')).toEqual([[{ reason: 'support_request' }]])
    await w
      .findAll('button')
      .filter((b) => b.text() === 'Cancel')[0]
      .trigger('click')
    expect(w.emitted('close')).toHaveLength(1)
    w.unmount()
  })
})

describe('PynActingAsBanner', () => {
  afterEach(() => vi.useRealTimers())

  const start = (at: string) => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(at))
    return mount(PynActingAsBanner, { props: { user: 'alice', session: activeAccessSession } })
  }

  it('names the account, reason and time left in a labelled region', async () => {
    const w = start('2026-11-20T09:18:00Z')
    await flushPromises()
    expect(w.attributes('role')).toBe('region')
    expect(w.attributes('aria-label')).toBe('Access session')
    expect(w.text()).toContain('Acting as alice')
    expect(w.text()).toContain('Support request')
    expect(w.find('[data-left]').text()).toBe('42 minutes left')
    expect(w.find('[role="status"]').text()).toBe('Acting as alice. 42 minutes left.')
    w.unmount()
  })

  it('counts down visibly but announces only at each stage, and expires once', async () => {
    const w = start('2026-11-20T09:53:00Z')
    await flushPromises()
    const spoken = () => w.find('[role="status"]').text()
    await vi.advanceTimersByTimeAsync(60_000)
    expect(w.find('[data-left]').text()).toBe('6 minutes left')
    expect(spoken()).toContain('7 minutes left')
    await vi.advanceTimersByTimeAsync(60_000)
    expect(spoken()).toContain('5 minutes left')
    await vi.advanceTimersByTimeAsync(60_000)
    expect(w.find('[data-left]').text()).toBe('4 minutes left')
    expect(spoken()).toContain('5 minutes left')
    await vi.advanceTimersByTimeAsync(3 * 60_000)
    expect(spoken()).toContain('Less than a minute left')
    expect(w.emitted('expired')).toBeUndefined()
    await vi.advanceTimersByTimeAsync(120_000)
    expect(spoken()).toContain('Time is up')
    expect(w.emitted('expired')).toHaveLength(1)
    w.unmount()
  })

  it('expires at once when mounted late', async () => {
    const w = start('2026-11-20T11:00:00Z')
    await flushPromises()
    expect(w.emitted('expired')).toHaveLength(1)
    w.unmount()
  })

  it('emits end, and not while busy, keeping the button focusable', async () => {
    const w = start('2026-11-20T09:18:00Z')
    await w.find('button').trigger('click')
    expect(w.emitted('end')).toHaveLength(1)
    await w.setProps({ busy: true, error: 'refused' })
    await w.find('button').trigger('click')
    expect(w.emitted('end')).toHaveLength(1)
    expect(w.find('button').attributes('disabled')).toBeUndefined()
    expect(w.find('button').attributes('aria-disabled')).toBe('true')
    expect(w.find('[role="alert"]').text()).toBe('refused')
    w.unmount()
  })
})

describe('PynAccessSessionEnded', () => {
  it('takes focus on its heading and emits leave', async () => {
    const w = mount(PynAccessSessionEnded, { props: { user: 'alice' }, attachTo: document.body })
    expect(document.activeElement).toBe(w.find('h2').element)
    expect(w.text()).toContain('Nothing more can be done as alice')
    await w.find('button').trigger('click')
    expect(w.emitted('leave')).toHaveLength(1)
    w.unmount()
  })
})

describe('PynTopBar hideSettings', () => {
  it('drops Settings and Server administration from the account menu', () => {
    const ids = (hideSettings: boolean) => {
      const w = mount(PynTopBar, {
        props: { user: 'alice', theme: 'system', admin: true, hideSettings },
      })
      const menus = w.findAllComponents({ name: 'PynMenu' })
      return menus.flatMap((m) => (m.props('items') as { id: string }[]).map((i) => i.id))
    }
    expect(ids(false)).toEqual(expect.arrayContaining(['settings', 'admin']))
    const hidden = ids(true)
    expect(hidden).toContain('sign-out')
    expect(hidden).not.toContain('settings')
    expect(hidden).not.toContain('admin')
  })

  it('drops the other actions an access session refuses, in the bar and the drawer', async () => {
    const shown = async (hideSettings: boolean) => {
      const w = mount(PynTopBar, {
        props: {
          user: 'alice',
          theme: 'system',
          hideSettings,
          notifications: 1,
          owners: [{ name: 'alice', kind: 'user' as const }],
        },
        global: { stubs: { teleport: true } },
      })
      await w.find('[data-menu-button]').trigger('click')
      await w.find('[data-bell]').trigger('click')
      const menus = w.findAllComponents({ name: 'PynMenu' })
      const items = menus.flatMap((m) => m.props('items') as { href?: string }[])
      const links = w.findAll('a[href]').map((a) => a.attributes('href'))
      const hrefs = new Set([...items.map((i) => i.href), ...links])
      w.unmount()
      return hrefs
    }
    const refused = [
      '/_/new',
      '/_/new-org',
      '/_/people',
      '/_/orgs',
      '/_/watching',
      '/_/invitations',
    ]
    expect([...(await shown(false))]).toEqual(expect.arrayContaining(refused))
    const hidden = await shown(true)
    expect(refused.filter((href) => hidden.has(href))).toEqual([])
    expect(hidden).toContain('/_/explore')
  })
})

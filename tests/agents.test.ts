import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import {
  AGENT_RESOURCES,
  PynAgentForm,
  PynAgents,
  PynLockBadge,
  PynLockHolder,
  PynOrgAgentSetting,
  PynTokenForm,
  agentSetupLines,
  agentStatus,
  agentSummary,
  ceilingNotes,
  youLabel,
} from '../src'
import { addPermission, chooseRepo } from './pick-helpers'
import { agentCreated, agentList, agentNow, agentRepos } from '../src/stories/agent-data'
import { tokenNow, tokenOwners, tokenRepos } from '../src/stories/token-data'

const mounted: ReturnType<typeof mount>[] = []
const track = <T extends ReturnType<typeof mount>>(w: T): T => {
  mounted.push(w)
  return w
}
afterEach(() => mounted.splice(0).forEach((w) => w.unmount()))

const form = (props = {}) =>
  track(
    mount(PynAgentForm, {
      attachTo: document.body,
      props: { repos: agentRepos, now: agentNow.toISOString(), ...props },
    }),
  )

describe('agent state', () => {
  it('flags agents about to expire, expired and revoked', () => {
    expect(agentList.map((a) => agentStatus(a, agentNow))).toEqual([
      'active',
      'expiring',
      'expired',
      'revoked',
    ])
  })

  it('marks a repository where the person holds less than the access asked', () => {
    const notes = ceilingNotes(agentRepos, ['alice/game', 'acme/tools', 'acme/site'], 'write')
    expect(notes).toEqual({ 'acme/site': 'read only for you in acme/site' })
    expect(ceilingNotes(agentRepos, ['acme/site'], 'read')).toEqual({})
    expect(ceilingNotes(agentRepos, ['acme/tools'], 'admin')).toEqual({
      'acme/tools': 'read and write for you in acme/tools',
    })
  })

  it('summarises in words', () => {
    const base = {
      name: 'agent-1',
      access: 'write' as const,
      repositories: { mode: 'selected' as const, repos: ['alice/game', 'alice/site'] },
      permissions: [],
      expiresAt: '2027-01-12T12:00:00Z',
    }
    expect(agentSummary(base)).toBe(
      'agent-1 can read and write alice/game and alice/site until Jan 12 2027.',
    )
    expect(agentSummary({ ...base, expiresAt: null, access: 'read' })).toContain(
      'can read alice/game and alice/site with no expiry',
    )
    expect(agentSummary({ ...base, repositories: { mode: 'all' } })).toContain(
      'all your repositories, including future ones',
    )
  })

  it('fills the server and repository into the setup commands', () => {
    const lines = agentSetupLines(agentCreated)
    expect(lines).toContain('export PYN_SERVER=https://pyn.example.com')
    expect(lines).toContain('pyn clone alice/game')
  })

  it('writes the holder as the person with the agent', () => {
    expect(youLabel('agent-1', 'You')).toBe('You (agent-1)')
    expect(youLabel(null, 'You')).toBe('You')
  })
})

describe('PynAgentForm', () => {
  it('starts with none chosen, read only and 30 days', () => {
    const w = form()
    expect(w.find('[data-repositories] input[value=selected]').element).toHaveProperty(
      'checked',
      true,
    )
    expect(w.find('[data-access] input[value=read]').element).toHaveProperty('checked', true)
    expect(w.find('select[id$=-expiry]').element).toHaveProperty('value', '30')
    expect(w.find('[data-summary]').text()).toContain('the repositories you choose')
  })

  it('asks for a name and a repository next to their fields', async () => {
    const w = form()
    await w.find('form').trigger('submit')
    expect(w.emitted('submit')).toBeUndefined()
    const alerts = w.findAll('[role=alert]').map((a) => a.text())
    expect(alerts).toEqual(['Give the agent a name.', 'Choose at least one repository.'])
    expect(w.find('input[placeholder=agent-1]').attributes('aria-invalid')).toBe('true')
  })

  it('shows a server refusal beside the name', () => {
    const w = form({ errors: { name: 'You already have an agent named agent-1.' } })
    expect(
      w.find('#' + w.find('input[placeholder=agent-1]').attributes('aria-describedby')).text(),
    ).toBe('You already have an agent named agent-1.')
  })

  it('notes a repository the person only reads when write is asked', async () => {
    const w = form()
    await w.find('input[placeholder=agent-1]').setValue('agent-1')
    for (const r of ['alice/game', 'acme/site']) await chooseRepo(w, r)
    expect(w.find('[aria-label="Selected repositories"]').text()).not.toContain('for you')
    await w.find('[data-access] input[value=write]').setValue()
    expect(w.find('[aria-label="Selected repositories"]').text()).toContain(
      'read only for you in acme/site',
    )
    expect(w.find('[data-summary]').text()).toContain('agent-1 can read and write alice/game')
  })

  it('submits read only access with the chosen repositories', async () => {
    const w = form()
    await w.find('input[placeholder=agent-1]').setValue('  agent-1 ')
    await chooseRepo(w, 'alice/game')
    await w.find('form').trigger('submit')
    expect(w.emitted('submit')![0]).toEqual([
      {
        name: 'agent-1',
        repositories: { mode: 'selected', repos: ['alice/game'] },
        access: 'read',
        permissions: [],
      },
    ])
  })

  it('submits all repositories and a custom expiry', async () => {
    const w = form()
    await w.find('input[placeholder=agent-1]').setValue('agent-2')
    await w.find('[data-repositories] input[value=all]').setValue()
    await w.find('select[id$=-expiry]').setValue('90')
    await w.find('form').trigger('submit')
    const sent = w.emitted('submit')![0]![0] as { repositories: unknown; expires_at: string }
    expect(sent.repositories).toEqual({ mode: 'all' })
    expect(sent.expires_at).toBe('2027-03-14T12:00:00.000Z')
  })

  it('offers the repository permissions for custom access and needs one', async () => {
    const w = form()
    await w.find('input[placeholder=agent-1]').setValue('agent-3')
    await w.find('[data-repositories] input[value=all]').setValue()
    await w.find('[data-access] input[value=custom]').setValue()
    for (const name of ['Contents', 'Locks'])
      await w.find(`button[aria-label="Remove ${name}"]`).trigger('click')
    await w.find('form').trigger('submit')
    expect(w.text()).toContain('Choose at least one permission.')
    await addPermission(w, 'Locks', 'admin')
    await w.find('form').trigger('submit')
    expect(w.emitted('submit')![0]![0]).toMatchObject({
      access: 'custom',
      permissions: [
        { resource: 'metadata', level: 'read' },
        { resource: 'locks', level: 'admin' },
      ],
    })
  })

  it('warns about full access and asks a second time before sending', async () => {
    const w = form()
    await w.find('input[placeholder=agent-1]').setValue('agent-4')
    await w.find('[data-repositories] input[value=all]').setValue()
    await w.find('[data-access] input[value=full]').setValue()
    const warning = w.find('[data-full-warning]').text()
    expect(warning).toContain('never delete, transfer or rename a repository')
    expect(warning).toContain('how you sign in')
    expect(warning).toContain('administrator session')
    expect(warning).not.toMatch(/commit/i)
    await w.find('form').trigger('submit')
    expect(w.emitted('submit')).toBeUndefined()
    const confirm = [...document.querySelectorAll('button')].find((b) =>
      b.textContent?.includes('Create with full access'),
    )!
    confirm.click()
    expect(w.emitted('submit')![0]![0]).toMatchObject({ access: 'full', permissions: [] })
  })

  it('does not ask again for the other access levels', async () => {
    const w = form()
    await w.find('input[placeholder=agent-1]').setValue('agent-1')
    await w.find('[data-repositories] input[value=all]').setValue()
    await w.find('form').trigger('submit')
    expect(w.emitted('submit')).toHaveLength(1)
  })
})

describe('PynAgents', () => {
  const make = (props = {}) =>
    track(
      mount(PynAgents, {
        attachTo: document.body,
        props: { agents: agentList, now: agentNow, ...props },
      }),
    )

  it('lists each agent with access, repositories, locks, last use and expiry', () => {
    const w = make()
    const items = w.findAll('li[data-status]')
    expect(items.map((i) => i.attributes('data-status'))).toEqual([
      'active',
      'expiring',
      'expired',
      'revoked',
    ])
    const first = items[0]!.text()
    for (const part of [
      'agent-1',
      'Read and write',
      'alice/game, alice/site',
      '2 locks held',
      'Dec 14 2026',
      'Jan 13 2027',
    ])
      expect(first).toContain(part)
    expect(items[1]!.text()).toContain('Expiring soon')
    expect(items[1]!.text()).toContain('Never used')
    expect(items[2]!.text()).toContain('Expired Dec 10 2026')
    expect(items[2]!.text()).toContain('Custom: contents: write, locks: admin')
    expect(items[3]!.text()).toContain('Revoked')
    expect(items[3]!.find('button[aria-label^=Revoke]').exists()).toBe(false)
  })

  it('opens the locks of an agent and releases one', async () => {
    const w = make()
    const toggle = w.find('li button[aria-expanded]')
    expect(toggle.attributes('aria-expanded')).toBe('false')
    await toggle.trigger('click')
    expect(toggle.attributes('aria-expanded')).toBe('true')
    const release = w.findAll('li button').filter((b) => b.text() === 'Release')
    await release[0]!.trigger('click')
    expect(w.emitted('releaseLock')![0]![0]).toBe('agent-aaaa')
    expect(w.emitted('releaseLock')![0]![1]).toMatchObject({ path: 'Content/World/Dungeon.umap' })
  })

  it('asks before revoking and says what happens', async () => {
    const w = make()
    await w.find('button[aria-label="Revoke agent-1"]').trigger('click')
    const dialog = document.querySelector('[role=dialog]')!
    expect(dialog.textContent).toContain('Revoke agent-1?')
    expect(dialog.textContent).toContain('stops working at once')
    expect(dialog.textContent).toContain('2 locks are released')
    expect(w.emitted('revoke')).toBeUndefined()
    ;[...dialog.querySelectorAll('button')].find((b) => b.textContent === 'Revoke agent')!.click()
    expect(w.emitted('revoke')![0]).toEqual(['agent-aaaa'])
  })

  it('shows an empty state and asks the app to add an agent', async () => {
    const w = make({ agents: [] })
    expect(w.text()).toContain('No coding agents yet')
    expect(w.find('[data-folded]').exists()).toBe(false)
    await w.find('button').trigger('click')
    expect(w.emitted('add')).toHaveLength(1)
  })

  it('links Add agent when given a page', () => {
    const w = make({ addHref: '/settings/agents/new' })
    expect(w.find('a[href="/settings/agents/new"]').text()).toBe('Add agent')
  })

  it('folds revoked and expired agents under a count', () => {
    const w = make()
    const live = w.findAll('ul')[0]!.findAll('li[data-status]')
    expect(live.map((i) => i.attributes('data-status'))).toEqual(['active', 'expiring'])
    const folded = w.find('[data-folded]')
    expect(folded.find('summary').text()).toBe('Revoked and expired (2)')
    expect(folded.findAll('li[data-status]')).toHaveLength(2)
    expect(folded.element.hasAttribute('open')).toBe(false)
  })

  it('shows the token once with the setup commands, then Done dismisses', async () => {
    const w = make({ created: agentCreated })
    expect(w.text()).toContain('shown once')
    expect(w.text()).toContain(agentCreated.secret)
    expect(w.find('pre').text()).toContain('pyn clone alice/game')
    await w
      .findAll('button')
      .find((b) => b.text() === 'Done')!
      .trigger('click')
    expect(w.emitted('dismiss')).toHaveLength(1)
  })
})

describe('PynOrgAgentSetting', () => {
  it('turns on at once and asks before turning off', async () => {
    const w = track(
      mount(PynOrgAgentSetting, { attachTo: document.body, props: { allowed: false } }),
    )
    await w.find('[role=switch], input').trigger('click')
    expect(w.emitted('change')![0]).toEqual([true])
    await w.setProps({ allowed: true })
    await w.find('[role=switch], input').trigger('click')
    expect(w.emitted('change')).toHaveLength(1)
    const dialog = document.querySelector('[role=dialog]')!
    expect(dialog.textContent).toContain('released')
    ;[...dialog.querySelectorAll('button')].find((b) => b.textContent === 'Turn off')!.click()
    expect(w.emitted('change')![1]).toEqual([false])
  })

  it('says what it cannot stop', () => {
    const w = track(mount(PynOrgAgentSetting, { props: { allowed: true } }))
    expect(w.text()).toContain('Allow agent tokens')
    expect(w.text()).toContain('ordinary token')
  })
})

describe('agent names on locks', () => {
  const lock = {
    path: 'a.umap',
    owner: 'alice',
    expires_at: '2026-12-14T15:00:00Z',
  }
  it('reads "You (agent-1)" in the badge and the holder', () => {
    const badge = mount(PynLockBadge, {
      props: { lock: { ...lock, agent: 'agent-1' }, me: 'alice', now: agentNow },
    })
    expect(badge.text()).toContain('You (agent-1)')
    const holder = mount(PynLockHolder, {
      props: { lock: { ...lock, agent: 'agent-1' }, me: 'alice', now: agentNow },
    })
    expect(holder.find('[data-holder]').attributes('aria-label')).toContain(
      'Locked by you (agent-1)',
    )
  })

  it('looks as before without an agent', () => {
    const badge = mount(PynLockBadge, { props: { lock, me: 'alice', now: agentNow } })
    expect(badge.text()).toContain('You')
    expect(badge.text()).not.toContain('(')
  })
})

describe('shared pieces keep the token form working', () => {
  it('still picks repositories and permissions', async () => {
    const w = mount(PynTokenForm, {
      props: { owners: tokenOwners, repos: tokenRepos, now: tokenNow },
    })
    await w.find('input[value=selected]').setValue()
    await chooseRepo(w, 'acme/game')
    expect(w.find('[aria-label="Selected repositories"]').text()).toContain('acme/game')
    await w.find('input[value=all]').setValue()
    await addPermission(w, 'Contents', 'write')
    expect(w.find('select[aria-label="Access level for Contents"]').exists()).toBe(true)
  })
})

it('offers an agent the settings, never people', () => {
  const offered = AGENT_RESOURCES.map((r) => r.resource)
  expect(offered).not.toContain('members')
  expect(AGENT_RESOURCES.find((r) => r.resource === 'administration')?.label).toBe('Settings')
})

describe('forms emit dirty', () => {
  const flags = (w: ReturnType<typeof mount>) => (w.emitted('dirty') ?? []).map((e) => e[0])

  it('the agent form follows typing, repositories and permissions', async () => {
    const w = form()
    const name = w.find('input[placeholder="agent-1"]')
    await name.setValue('a')
    await name.setValue('')
    await chooseRepo(w, 'alice/game')
    await addPermission(w, 'Settings', 'write')
    expect(flags(w)).toEqual([true, false, true])
  })

  it('the agent form is clean again after a reset', async () => {
    const w = form()
    await chooseRepo(w, 'alice/game')
    await w.find('[aria-label^="Remove"]').trigger('click')
    expect(flags(w)).toEqual([true, false])
  })

  it('the token form follows typing, repositories and permissions', async () => {
    const w = track(
      mount(PynTokenForm, {
        attachTo: document.body,
        props: { owners: tokenOwners, repos: tokenRepos, now: tokenNow },
      }),
    )
    await w.find('input[placeholder="ci"]').setValue('x')
    await w.find('input[placeholder="ci"]').setValue('')
    await w.find('input[value=selected]').setValue()
    await chooseRepo(w, 'acme/game')
    await addPermission(w, 'Contents', 'write')
    expect(flags(w)).toEqual([true, false, true])
  })
})

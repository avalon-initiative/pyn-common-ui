import { afterEach, describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import {
  PynAgents,
  PynFileBar,
  PynFileView,
  PynLocksPage,
  PynMergeBox,
  PynMyLocks,
  PynTokens,
  pullLocksByOthers,
} from '../src'
import type { ActivityKind } from '../src'
import { agentList, agentNow, agentRepos } from '../src/stories/agent-data'
import { lockedEntry } from '../src/stories/file-data'
import { now } from '../src/stories/landing-data'
import { locksPageLocks, locksPageNow } from '../src/stories/locks-page-data'
import { agentLockedPull, lockedPull } from '../src/stories/pull-request-data'
import { tokenList, tokenOwners, tokenRepos } from '../src/stories/token-data'

const mounted: ReturnType<typeof mount>[] = []
const track = <T extends ReturnType<typeof mount>>(w: T): T => {
  mounted.push(w)
  return w
}
afterEach(() => mounted.splice(0).forEach((w) => w.unmount()))

const dialog = () => document.querySelector('[role=dialog]')
const confirmButton = () =>
  [...(dialog()?.querySelectorAll('button') ?? [])].find(
    (b) => b.textContent?.trim() === 'Take over',
  )

const agentEntry = {
  ...lockedEntry,
  lock: { ...lockedEntry.lock!, owner: 'jamie', agent: 'agent-1' },
}
const bar = (props = {}) =>
  track(
    mount(PynFileBar, {
      attachTo: document.body,
      props: { owner: 'acme', name: 'q', me: 'jamie', now, entry: agentEntry, ...props },
    }),
  )

describe('Take over', () => {
  it('reaches the file view', () => {
    const w = track(
      mount(PynFileView, {
        props: {
          owner: 'acme',
          name: 'q',
          path: agentEntry.path,
          body: { kind: 'binary' },
          me: 'jamie',
          now,
          entry: agentEntry,
          takeable: true,
        },
      }),
    )
    w.findComponent(PynFileBar).vm.$emit('takeOver')
    expect(w.find('[data-take-over]').exists()).toBe(true)
    expect(w.emitted('takeOver')).toHaveLength(1)
  })

  it('is off without takeable and without an agent lock', () => {
    expect(bar().find('[data-take-over]').exists()).toBe(false)
    const plain = { ...lockedEntry, lock: { ...lockedEntry.lock!, owner: 'jamie' } }
    expect(bar({ takeable: true, entry: plain }).find('[data-take-over]').exists()).toBe(false)
  })

  it('asks first, names the agent, and emits only on confirm', async () => {
    const w = bar({ takeable: true })
    await w.find('[data-take-over]').trigger('click')
    expect(dialog()?.textContent).toContain('agent-1')
    expect(dialog()?.textContent).toContain('can no longer publish')
    expect(w.emitted('takeOver')).toBeUndefined()
    confirmButton()!.click()
    expect(w.emitted('takeOver')).toHaveLength(1)
  })

  it('shows on the locks page for an own agent only', async () => {
    const locks = locksPageLocks.map((l) => (l.owner === 'alice' ? { ...l, agent: 'agent-1' } : l))
    const w = track(
      mount(PynLocksPage, {
        attachTo: document.body,
        props: { locks, now: locksPageNow, me: 'alice', takeable: true },
      }),
    )
    expect(w.findAll('[data-take-over]')).toHaveLength(1)
    await w.find('[data-take-over]').trigger('click')
    confirmButton()!.click()
    expect(w.emitted('takeOver')![0]![0]).toMatchObject({ agent: 'agent-1' })
  })

  it('shows on my locks and on an agent list, with the agent name', async () => {
    const mine = [{ ...agentList[0]!.locks[0]!, agent: 'agent-1' }]
    const l = track(
      mount(PynMyLocks, { attachTo: document.body, props: { locks: mine, takeable: true } }),
    )
    expect(l.findAll('[data-take-over]')).toHaveLength(1)
    const a = track(
      mount(PynAgents, {
        attachTo: document.body,
        props: { agents: agentList, repos: agentRepos, now: agentNow, takeable: true },
      }),
    )
    await a.find('button[aria-expanded]').trigger('click')
    expect(a.find('[data-take-over]').attributes('aria-label')).toContain(agentList[0]!.name)
    await a.find('[data-take-over]').trigger('click')
    confirmButton()!.click()
    expect(a.emitted('takeOver')![0]![0]).toBe(agentList[0]!.id)
  })
})

describe('own agent locks and links', () => {
  it("counts a lock of the viewer's agent as held by someone else", () => {
    expect(pullLocksByOthers(agentLockedPull.locks, 'jamie')).toHaveLength(1)
    expect(pullLocksByOthers(lockedPull.locks, 'jamie')).toHaveLength(1)
    const w = track(mount(PynMergeBox, { props: { pull: agentLockedPull, me: 'jamie', now } }))
    expect(w.find('[data-agent-lock]').text()).toBe('Your agent agent-1')
    expect(w.find('[data-merge]').attributes('disabled')).toBeDefined()
  })

  it('links the tokens and agents pages to each other', () => {
    const t = track(
      mount(PynTokens, {
        props: { tokens: tokenList, owners: tokenOwners, repos: tokenRepos, agentsHref: '/a' },
      }),
    )
    expect(t.find('[data-agents-link]').attributes('href')).toBe('/a')
    const a = track(
      mount(PynAgents, {
        props: { agents: [], repos: agentRepos, tokensHref: '/t' },
      }),
    )
    expect(a.find('[data-tokens-link]').attributes('href')).toBe('/t')
    expect(
      track(mount(PynAgents, { props: { agents: [], repos: [] } }))
        .find('[data-tokens-link]')
        .exists(),
    ).toBe(false)
  })

  it('knows the pull activity kind', () => {
    const kind: ActivityKind = 'pull'
    expect(kind).toBe('pull')
  })
})

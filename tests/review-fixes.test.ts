import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { chooseRepo } from './pick-helpers'
import {
  PynAgentForm,
  PynAgents,
  PynFileBar,
  PynHistory,
  PynOrgAgentSetting,
  PynPullRequestPage,
  PynRepoPicker,
  PynSecretReveal,
  PynTokenForm,
  agentSetupLines,
  ceilingNotes,
  lockRowFromMine,
  requestedLevel,
} from '../src'
import type { Revision } from '../src'
import { agentCreated, agentList, agentNow, agentRepos } from '../src/stories/agent-data'
import { lockfile } from '../src/stories/diff-data'
import { lockedEntry } from '../src/stories/file-data'
import { now } from '../src/stories/landing-data'
import { discussion, pullThreads, reviewedPull } from '../src/stories/pull-request-data'
import { tokenNow, tokenOwners, tokenRepos } from '../src/stories/token-data'

const mounted: ReturnType<typeof mount>[] = []
const make = ((c: object, o: object) => {
  const w = mount(c as never, { attachTo: document.body, ...o })
  mounted.push(w)
  return w
}) as typeof mount
afterEach(() => mounted.splice(0).forEach((w) => w.unmount()))

const page = {
  pull: reviewedPull,
  basePath: '/acme/castle-quest/pulls/42',
  owner: 'acme',
  name: 'castle-quest',
  me: 'jamie',
  now,
}

describe('drafts cleared by the page', () => {
  it('drops a reply when the reply form moves to another thread or closes', async () => {
    const w = make(PynPullRequestPage, {
      props: {
        ...page,
        tab: 'files',
        files: [lockfile],
        discussion: { ...discussion, replying: pullThreads[0]!.id },
        replyDraft: 'Half a reply',
      },
    })
    await w.setProps({ discussion: { ...discussion, replying: pullThreads[1]!.id } })
    expect(w.emitted('update:replyDraft')!.at(-1)).toEqual([''])
  })

  it('drops the review summary and outcome once the form closes', async () => {
    const w = make(PynPullRequestPage, {
      props: {
        ...page,
        canReview: true,
        reviewing: true,
        reviewBody: 'x',
        reviewVerdict: 'approve',
      },
    })
    await w.setProps({ reviewing: false })
    expect(w.emitted('update:reviewBody')!.at(-1)).toEqual([''])
    expect(w.emitted('update:reviewVerdict')!.at(-1)).toEqual(['comment'])
  })

  it('falls back to the discussion order and reply text when unbound', () => {
    const w = make(PynPullRequestPage, {
      props: {
        ...page,
        tab: 'files',
        files: [lockfile],
        discussion: {
          ...discussion,
          order: 'newest_first',
          replying: pullThreads[0]!.id,
          replyDraft: 'Held by the app',
        },
      },
    })
    expect((w.find('[data-thread] textarea').element as HTMLTextAreaElement).value).toBe(
      'Held by the app',
    )
  })
})

describe('PynOrgAgentSetting cancel', () => {
  it('puts the switch back so the next click turns it off again', async () => {
    const w = make(PynOrgAgentSetting, { props: { allowed: true } })
    await w.find('input').trigger('click')
    expect((w.find('input').element as HTMLInputElement).checked).toBe(false)
    const cancel = [...document.querySelectorAll('[role=dialog] button')].find(
      (b) => b.textContent === 'Cancel',
    ) as HTMLElement
    cancel.click()
    await w.vm.$nextTick()
    expect((w.find('input').element as HTMLInputElement).checked).toBe(true)
    await w.find('input').trigger('click')
    expect(w.emitted('change')).toBeUndefined()
  })
})

describe('token shown once', () => {
  it('resets Copied when the secret changes', async () => {
    const w = make(PynSecretReveal, { props: { secret: 'one' } })
    Object.assign(navigator, { clipboard: { writeText: () => Promise.resolve() } })
    await w.find('button').trigger('click')
    await new Promise((r) => setTimeout(r))
    expect(w.find('button').text()).toBe('Copied')
    await w.setProps({ secret: 'two' })
    expect(w.find('button').text()).toBe('Copy')
  })

  it('keeps the token out of the commands', () => {
    const lines = agentSetupLines(agentCreated).join('\n')
    expect(lines).not.toContain(agentCreated.secret)
    expect(lines).toContain('export PYN_TOKEN=<token>')
  })

  it('hides Add agent while the token is shown and focuses the token', async () => {
    const w = make(PynAgents, {
      props: { agents: agentList, repos: agentRepos, now: agentNow },
    })
    expect(w.findAll('button').some((b) => b.text() === 'Add agent')).toBe(true)
    await w.setProps({ created: agentCreated })
    expect(w.findAll('button').some((b) => b.text() === 'Add agent')).toBe(false)
    await w.vm.$nextTick()
    expect(document.activeElement).toBe(w.find('[tabindex="-1"]').element)
  })
})

describe('focus in the add flow', () => {
  it('Add agent focuses the name and Cancel returns to the button', async () => {
    const w = make(PynAgents, { props: { agents: agentList, repos: agentRepos, now: agentNow } })
    const add = w.findAll('button').find((b) => b.text() === 'Add agent')!
    await add.trigger('click')
    await w.vm.$nextTick()
    expect(document.activeElement).toBe(w.find('input[placeholder=agent-1]').element)
    await w
      .findAll('button')
      .find((b) => b.text() === 'Cancel')!
      .trigger('click')
    await w.vm.$nextTick()
    await w.vm.$nextTick()
    expect(document.activeElement?.textContent?.trim()).toBe('Add agent')
  })

  it('puts the repository picker under "Only the ones I choose"', () => {
    const w = make(PynAgentForm, { props: { repos: agentRepos } })
    const kids = w.findAll('[data-repositories] > *')
    expect(kids[2]!.text()).toContain('Only the ones I choose')
    expect(kids[3]!.find('button[aria-haspopup=listbox]').exists()).toBe(true)
    expect(kids[4]!.text()).toContain('All my repositories')
  })
})

describe('your own agent holds the lock', () => {
  const lock = {
    path: lockedEntry.path,
    owner: 'jamie',
    agent: 'agent-1',
    expires_at: '2099-01-01T00:00:00Z',
  }
  it('keeps Edit off in the file bar and names the agent', () => {
    const w = make(PynFileBar, {
      props: {
        entry: { ...lockedEntry, lock },
        owner: 'acme',
        name: 'castle',
        me: 'jamie',
        now,
        editable: true,
      },
    })
    expect(w.find('[data-edit]').attributes('disabled')).toBeDefined()
    expect(w.find('[data-edit-blocked]').text()).toContain('Your agent agent-1')
  })
})

describe('smaller fixes', () => {
  it('lockRowFromMine keeps the agent', () => {
    const row = lockRowFromMine(
      { owner: 'a', name: 'b', path: 'p', acquired_at: 'x', expires_at: 'y', agent: 'agent-1' },
      'a',
    )
    expect(row.agent).toBe('agent-1')
  })

  it('a custom permission above the role asks for admin and gets the note', () => {
    const level = requestedLevel('custom', [{ resource: 'policy', level: 'write' }])
    expect(level).toBe('admin')
    expect(ceilingNotes(agentRepos, ['acme/tools'], level)).toHaveProperty('acme/tools')
  })

  it('the token form clears the repository search when the owner changes', async () => {
    const w = make(PynTokenForm, {
      props: { owners: tokenOwners, repos: tokenRepos, now: tokenNow },
    })
    await w.find('input[value=selected]').setValue()
    await chooseRepo(w, 'acme/game')
    await w.find('select').setValue('acme')
    expect(w.find('[aria-label="Selected repositories"]').exists()).toBe(false)
  })

  it('Enter in the repository search does not submit', async () => {
    let submitted = false
    const w = make(
      {
        components: { PynRepoPicker },
        template: '<form @submit.prevent="s"><PynRepoPicker :repos="[\'a/b\']" /></form>',
        methods: { s: () => (submitted = true) },
      },
      {},
    )
    await w.find('button').trigger('click')
    await w.find('input').trigger('keydown', { key: 'Enter' })
    expect(submitted).toBe(false)
  })

  it('shows a restore error on the revision it belongs to only', async () => {
    const revs: Revision[] = [2, 1].map((id) => ({
      id,
      path: 'a.umap',
      author: 'alice',
      message: `m${id}`,
      created_at: `2026-10-0${id}T10:00:00Z`,
      mode: 'shared',
    }))
    const w = make(PynHistory, {
      props: {
        revisions: revs,
        path: 'a.umap',
        now,
        restorable: () => true,
        restoreError: 'Failed',
      },
    })
    await w.findAll('[data-restore]')[0]!.trigger('click')
    expect(document.querySelector('[role=dialog] [role=alert]')).toBeNull()
    document.querySelector<HTMLElement>('[role=dialog] button + button')!.click()
    await w.vm.$nextTick()
    expect(document.querySelector('[role=dialog] [role=alert]')?.textContent).toBe('Failed')
    await w.setProps({ restoreErrorFor: 1 })
    expect(document.querySelector('[role=dialog] [role=alert]')).toBeNull()
  })
})

import { readFileSync } from 'node:fs'
import { flushPromises, mount } from '@vue/test-utils'
import { compileString } from 'sass'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PynHistory, PynLatestChange, PynPolicyPreview, PynTree } from '../src'
import { exclusivePaths, groupByCommit, groupByDay, shortHash } from '../src/state/history.state'
import type { Revision } from '../src'

const rev = (id: number, created_at: string, author = 'alice') => ({
  id,
  path: `f${id}.ts`,
  author,
  message: `m${id}`,
  created_at,
})
const revs = [
  rev(4, '2026-10-08T14:00:00Z'),
  rev(3, '2026-10-08T10:00:00Z', 'bob'),
  rev(2, '2026-10-06T12:00:00Z'),
  rev(1, '2026-10-08T12:00:00Z'),
]
const now = new Date('2026-10-09T12:00:00Z')
const H1 = '2d1461c8a9f3b7e05c6d4a1b2c3d4e5f60718293a4b5c6d7e8f9a0b1c2d3e4f5'
const H2 = '9f0e1d2c3b4a5968778695a4b3c2d1e0f9e8d7c6b5a4938271605f4e3d2c1b0a'
const branches = [{ name: 'main', isDefault: true }, { name: 'dev' }]

afterEach(() => vi.restoreAllMocks())

describe('groupByDay', () => {
  it('groups consecutive revisions by calendar day, keeping order', () => {
    const days = groupByDay(revs)
    expect(days.map((d) => d.items.map((r) => r.id))).toEqual([[4, 3], [2], [1]])
    expect(days[0]!.day).toBe('Oct 08 2026')
    expect(groupByDay([])).toEqual([])
  })
})

describe('PynHistory timeline', () => {
  it('keeps the shared keyboard focus ring on the user and date filters in compiled CSS', () => {
    const css = compileString(readFileSync('src/styles/PynHistory.module.scss', 'utf8'), {
      loadPaths: ['src/styles'],
    }).css
    expect(css).toMatch(
      /\.select select:not\(\[data-pointer\]\):focus-visible\s*\{[^}]*outline: 2px solid var\(--pyn-accent\);[^}]*outline-offset: 2px;/,
    )
  })

  it('keeps the ring after a keyboard selection fires a click and resets on blur', async () => {
    const w = mount(PynHistory, { props: { revisions: revs, now, users: ['alice'], range: 'all' } })
    const filters = w.findAll('select')
    expect(filters).toHaveLength(2)
    for (const filter of filters) {
      await filter.trigger('pointerdown')
      expect(filter.attributes('data-pointer')).toBeDefined()
      await filter.trigger('keydown', { key: 'ArrowDown' })
      await filter.trigger('click', { detail: 0 })
      expect(filter.attributes('data-pointer')).toBeUndefined()
      await filter.trigger('pointerdown')
      await filter.trigger('blur')
      expect(filter.attributes('data-pointer')).toBeUndefined()
    }
  })

  it('marks a filter on label click after blur, but not on an abandoned press', async () => {
    const w = mount(PynHistory, { props: { revisions: revs, now, users: ['alice'], range: 'all' } })
    const labels = w.findAll('label').filter((label) => label.find('select').exists())
    expect(labels).toHaveLength(2)
    for (const label of labels) {
      const filter = label.get('select')
      await label.trigger('pointerdown')
      await filter.trigger('blur')
      await label.trigger('click')
      expect(filter.attributes('data-pointer')).toBeDefined()

      await filter.trigger('blur')
      await label.trigger('pointerdown', { button: 2 })
      expect(filter.attributes('data-pointer')).toBeUndefined()
    }
  })

  it('renders a heading per day with a bordered list of rows', () => {
    const w = mount(PynHistory, { props: { revisions: revs, now } })
    expect(w.findAll('h3').map((h) => h.text())).toEqual([
      'Changes on Oct 08 2026',
      'Changes on Oct 06 2026',
      'Changes on Oct 08 2026',
    ])
    expect(w.findAll('li')).toHaveLength(4)
  })

  it('shows the title and toolbar only when given', async () => {
    const plain = mount(PynHistory, { props: { revisions: revs } })
    expect(plain.find('h2').exists()).toBe(false)
    expect(plain.find('select').exists()).toBe(false)
    const w = mount(PynHistory, {
      props: {
        revisions: revs,
        title: 'History',
        branch: 'main',
        branches,
        users: ['alice', 'bob'],
        user: '',
        range: 'all',
      },
    })
    expect(w.find('h2').text()).toBe('History')
    expect(w.find('button[aria-haspopup=listbox]').text()).toContain('main')
    const [users, range] = w.findAll('select')
    await users!.setValue('bob')
    await range!.setValue('week')
    expect(w.emitted('selectUser')).toEqual([['bob']])
    expect(w.emitted('selectRange')).toEqual([['week']])
    expect(users!.findAll('option').map((o) => o.text())).toEqual(['All users', 'alice', 'bob'])
  })

  it('emits selectBranch from the picker', async () => {
    const w = mount(PynHistory, { props: { revisions: revs, branch: 'main', branches } })
    await w.find('button[aria-haspopup=listbox]').trigger('click')
    await w.findAll('[role=option]')[1]!.trigger('click')
    expect(w.emitted('selectBranch')).toEqual([['dev', 'branch']])
  })

  it('copies the full commit hash and links the short one to the commit', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    const w = mount(PynHistory, {
      props: {
        revisions: [{ ...revs[0]!, commit: H1 }],
        browseHref: (r: Revision) => `/o/n/tree/${r.commit}`,
        commitHref: (c: string) => `/o/n/commit/${c}`,
      },
    })
    await w.find('button[aria-label="Copy commit 2d1461c8a9"]').trigger('click')
    await vi.waitFor(() => expect(w.emitted('copy')).toEqual([[H1]]))
    expect(writeText).toHaveBeenCalledWith(H1)
    const link = w.find(`a[href="/o/n/commit/${H1}"]`)
    expect(link.text()).toBe('2d1461c8a9')
    await link.trigger('click')
    expect(w.emitted('commit')).toEqual([[H1]])
    expect(w.find('a[aria-label="Browse the repository at 2d1461c8a9"]').attributes('href')).toBe(
      `/o/n/tree/${H1}`,
    )
    const bare = mount(PynHistory, { props: { revisions: [{ ...revs[0]!, commit: H1 }] } })
    expect(bare.find('a').exists()).toBe(false)
    expect(bare.find('li code').text()).toBe('2d1461c8a9')
    vi.unstubAllGlobals()
  })

  it('shows a signature badge from each revision, none for unsigned or older servers', () => {
    const signed = revs.map((r) =>
      r.id === 3
        ? { ...r, verification: { state: 'verified' as const, signer: 'bob' } }
        : r.id === 2
          ? { ...r, verification: { state: 'unsigned' as const } }
          : r,
    )
    const w = mount(PynHistory, { props: { revisions: signed } })
    const badges = w.findAll('[data-signature]')
    expect(badges).toHaveLength(1)
    expect(badges[0]!.text()).toBe('Verified')
    expect(badges[0]!.element.closest('li')!.textContent).toContain('m3')
    expect(
      mount(PynHistory, { props: { revisions: revs } })
        .find('[data-signature]')
        .exists(),
    ).toBe(false)
  })
})

describe('commit rows', () => {
  const at = '2026-10-08T11:00:00Z'
  const r = (id: number, path: string, commit: string, mode: 'shared' | 'exclusive') => ({
    id,
    path,
    author: 'alice',
    message: 'Change',
    created_at: at,
    commit,
    mode,
  })

  it('shortens a hash to the 10 characters pyn log prints', () => {
    expect(shortHash(H1)).toBe('2d1461c8a9')
  })

  it('groups consecutive revisions of one commit, and each legacy revision alone', () => {
    const groups = groupByCommit([
      r(3, 'a.ts', H1, 'shared'),
      r(2, 'b.umap', H1, 'exclusive'),
      r(1, 'a.ts', H2, 'shared'),
      { id: 7, path: 'x', author: 'a', message: 'm', created_at: at },
      { id: 6, path: 'y', author: 'a', message: 'm', created_at: at },
    ])
    expect(groups.map((g) => [g.commit, g.revisions.length])).toEqual([
      [H1, 2],
      [H2, 1],
      [null, 1],
      [null, 1],
    ])
  })

  it('marks a path exclusive by its newest listed revision', () => {
    const set = exclusivePaths([
      r(3, 'm.umap', H1, 'exclusive'),
      r(2, 'm.umap', H2, 'shared'),
      r(5, 'a.ts', H1, 'shared'),
      r(4, 'a.ts', H2, 'exclusive'),
    ])
    expect([...set]).toEqual(['m.umap'])
  })

  it('lists no file on the row, only how many changed', () => {
    const w = mount(PynHistory, {
      props: {
        revisions: [
          r(4, 'Source/Game.ts', H1, 'shared'),
          { ...r(3, 'Maps/Main.umap', H1, 'exclusive'), restored_from: 1 },
          r(2, 'Maps/Main.umap', H2, 'exclusive'),
        ],
      },
    })
    expect(w.findAll('[data-file-summary]').map((s) => s.text())).toEqual([
      '2 files changed · 1 exclusive · 1 restored',
      '1 file changed · 1 exclusive',
    ])
    expect(w.text()).not.toContain('Maps/Main.umap')
    expect(w.findAll('[data-changed-files]')).toHaveLength(2)
    expect(w.findAll('button[aria-label^="Copy commit"]')).toHaveLength(2)
  })

  it('lists the paths in a dialog, rN only on exclusive ones, and returns focus on Escape', async () => {
    const w = mount(PynHistory, {
      attachTo: document.body,
      props: {
        commitHref: (c: string) => `/c/${c}`,
        revisions: [
          { ...r(4, 'Source/Game.ts', H1, 'shared'), message: 'Change\n\nWhy it changed.' },
          { ...r(3, 'Maps/Main.umap', H1, 'exclusive'), restored_from: 1 },
        ],
      },
    })
    const open = w.get('[data-changed-files]')
    await open.trigger('click')
    await flushPromises()
    const dialog = document.querySelector<HTMLElement>('[role=dialog]')!
    expect(document.activeElement).toBe(dialog)
    expect(dialog.textContent).toContain('Why it changed.')
    expect(dialog.textContent).toContain(H1)
    expect(dialog.querySelector(`a[href="/c/${H1}"]`)!.textContent).toBe('View commit')
    const rows = [...dialog.querySelectorAll('li')].map((l) => l.textContent!.replace(/\s+/g, ' '))
    expect(rows[0]!.trim()).toBe('Source/Game.ts')
    expect(rows[1]).toContain('r3')
    expect(rows[1]).toContain('restored from r1')
    dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await flushPromises()
    expect(document.querySelector('[role=dialog]')).toBeNull()
    expect(document.activeElement).toBe(open.element)
    w.unmount()
  })

  it('renders a very large commit in steps and filters it by path', async () => {
    const many = Array.from({ length: 250 }, (_, i) => r(i, `Assets/f${i}.uasset`, H1, 'shared'))
    const w = mount(PynHistory, { attachTo: document.body, props: { revisions: many } })
    await w.get('[data-changed-files]').trigger('click')
    const dialog = document.querySelector<HTMLElement>('[role=dialog]')!
    const rows = () => dialog.querySelectorAll('li')
    expect(rows()).toHaveLength(100)
    const more = [...dialog.querySelectorAll('button')].find(
      (b) => b.textContent!.trim() === 'Show more files',
    )!
    more.focus()
    more.click()
    await flushPromises()
    expect(rows()).toHaveLength(200)
    expect(document.activeElement).toBe(rows()[100])
    const input = dialog.querySelector('input')!
    input.value = 'F24'
    input.dispatchEvent(new Event('input'))
    await flushPromises()
    expect(rows()).toHaveLength(11)
    w.unmount()
  })

  it('says a commit cut by the page may hold more, and loads it from the dialog', async () => {
    const w = mount(PynHistory, {
      attachTo: document.body,
      props: { revisions: [r(2, 'a.ts', H1, 'shared')], hasMore: true },
    })
    expect(w.get('[data-file-summary]').text()).toBe('1+ files changed')
    await w.get('[data-changed-files]').trigger('click')
    const button = document.querySelector<HTMLElement>('[data-more-files]')!
    button.focus()
    button.click()
    expect(w.emitted('more')).toHaveLength(1)
    await w.setProps({
      hasMore: false,
      revisions: [r(2, 'a.ts', H1, 'shared'), r(1, 'b.ts', H1, 'shared')],
    })
    await flushPromises()
    const dialog = document.querySelector<HTMLElement>('[role=dialog]')!
    expect(dialog.querySelectorAll('li')).toHaveLength(2)
    expect(dialog.contains(document.activeElement)).toBe(true)
    expect(dialog.querySelector('[data-more-files]')).toBeNull()
    w.unmount()
  })

  it('shows the total of a commit that lists only some of its files', async () => {
    const w = mount(PynHistory, {
      attachTo: document.body,
      props: {
        revisions: [
          r(4, 'a.uasset', H1, 'exclusive'),
          { ...r(3, 'b.ts', H1, 'shared'), restored_from: 1 },
        ],
        fileCounts: { [H1]: 1200 },
        hasMore: true,
      },
    })
    expect(w.get('[data-file-summary]').text()).toBe('1,200 files changed')
    await w.get('[data-changed-files]').trigger('click')
    const dialog = document.querySelector<HTMLElement>('[role=dialog]')!
    const status = dialog.querySelector('input + [role=status]')!
    expect(status.textContent).toContain('2 of 2 listed files shown')
    expect(status.textContent).toContain('Only the first 2 of 1,200 files are listed.')
    expect(dialog.querySelector('[data-more-files]')).toBeNull()
    const input = dialog.querySelector('input')!
    input.value = 'nothing'
    input.dispatchEvent(new Event('input'))
    await flushPromises()
    expect(dialog.textContent).toContain('No listed file matches.')
    expect(dialog.textContent).not.toContain('No changed file matches.')
    w.unmount()
  })

  it('treats a commit whose total is all listed as complete, on the last row too', async () => {
    const w = mount(PynHistory, {
      attachTo: document.body,
      props: {
        revisions: [r(4, 'a.uasset', H1, 'exclusive'), r(3, 'b.ts', H1, 'shared')],
        fileCounts: { [H1]: 2 },
        hasMore: true,
      },
    })
    expect(w.get('[data-file-summary]').text()).toBe('2 files changed · 1 exclusive')
    await w.get('[data-changed-files]').trigger('click')
    const dialog = document.querySelector<HTMLElement>('[role=dialog]')!
    expect(dialog.textContent).not.toContain('are listed')
    expect(dialog.querySelector('[data-more-files]')).toBeNull()
    w.unmount()
  })

  it('shows rN in the per-path view only when the newest listed revision is exclusive', () => {
    const converted = mount(PynHistory, {
      props: {
        path: 'm.umap',
        revisions: [r(2, 'm.umap', H1, 'exclusive'), r(1, 'm.umap', H2, 'shared')],
      },
    })
    expect(converted.find('ul[aria-label="Changed paths"]').exists()).toBe(false)
    expect(converted.findAll('li code').map((c) => c.text())).toEqual([
      '2d1461c8a9',
      'r2',
      '9f0e1d2c3b',
      'r1',
    ])
    const shared = mount(PynHistory, {
      props: {
        path: 'a.ts',
        revisions: [r(2, 'a.ts', H1, 'shared'), r(1, 'a.ts', H2, 'exclusive')],
      },
    })
    expect(shared.findAll('li code').map((c) => c.text())).toEqual(['2d1461c8a9', '9f0e1d2c3b'])
  })
})

describe('versions without a revision number', () => {
  const at = '2026-10-08T11:00:00Z'
  const shared = {
    id: null,
    path: 'a.ts',
    author: 'alice',
    message: 'Change',
    created_at: at,
    commit: H1,
    mode: 'shared' as const,
  }

  it('names them by short hash in the history, the tree and the latest change', () => {
    const history = mount(PynHistory, { props: { path: 'a.ts', revisions: [shared] } })
    expect(history.findAll('li code').map((c) => c.text())).toEqual(['2d1461c8a9'])
    const latest = mount(PynLatestChange, { props: { change: shared } })
    expect(latest.text()).toContain('2d1461c8a9')
    expect(latest.find('[title^="Revision"]').exists()).toBe(false)
    const entry = { kind: 'file' as const, name: 'a.ts', path: 'a.ts', mode: 'shared' as const }
    const tree = mount(PynTree, {
      props: { owner: 'o', name: 'n', entries: [{ ...entry, last_change: shared }] },
    })
    expect(tree.find('td span[title]').attributes('title')).toBe('2d1461c8a9 by alice')
  })

  it('shows no rN for an unnumbered version of a path that is exclusive now', () => {
    const w = mount(PynHistory, {
      props: {
        path: 'a.ts',
        revisions: [
          { ...shared, id: 2, commit: H2, mode: 'exclusive', created_at: '2026-10-09T11:00:00Z' },
          shared,
        ],
      },
    })
    expect(w.findAll('li code').map((c) => c.text())).toEqual(['9f0e1d2c3b', 'r2', '2d1461c8a9'])
  })

  it('takes the newest mode by date when a version has no number', () => {
    const exclusive = { ...shared, id: 1, mode: 'exclusive' as const }
    const later = { ...shared, created_at: '2026-10-09T11:00:00Z' }
    expect([...exclusivePaths([later, exclusive])]).toEqual([])
    expect([...exclusivePaths([exclusive, later])]).toEqual([])
  })

  it('names a stranded one by short hash in the policy preview', () => {
    const version = {
      path: 'a.ts',
      branch: 'dev',
      branch_owner: 'sam',
      commit: H1,
      author: 'sam',
      created_at: at,
    }
    const section = (revision: number | null) =>
      mount(PynPolicyPreview, {
        props: {
          preview: {
            to_exclusive: ['a.ts'],
            to_shared: [],
            released_locks: [],
            stranded: [{ ...version, revision }],
          },
        },
      }).find('[data-section="stranded"]')
    expect(section(null).text()).toContain('2d1461c8a9')
    expect(section(7).text()).not.toContain('2d1461c8a9')
  })
})

describe('commit body toggle', () => {
  const withBody = { ...revs[0]!, message: 'Subject\n\nMore detail here.\n' }

  it('shows no toggle for a commit without a body', () => {
    const w = mount(PynHistory, { props: { revisions: [revs[0]!] } })
    expect(w.find('button[aria-expanded]').exists()).toBe(false)
    expect(w.text()).not.toContain('Description')
  })

  it('expands and collapses the body from an ellipsis button', async () => {
    const w = mount(PynHistory, { props: { revisions: [withBody] }, attachTo: document.body })
    const btn = w.find('button[aria-expanded]')
    expect(btn.attributes('aria-label')).toBe('Description of Subject')
    expect(btn.text()).toBe('')
    const body = w.find(`#${CSS.escape(btn.attributes('aria-controls')!)}`)
    expect(body.text()).toContain('More detail here.')
    expect((body.element as HTMLElement).style.display).toBe('none')
    expect(w.text()).not.toContain('Description')

    await btn.trigger('click')
    expect(btn.attributes('aria-expanded')).toBe('true')
    expect(btn.attributes('aria-label')).toBe('Description of Subject')
    expect((body.element as HTMLElement).style.display).not.toBe('none')

    await btn.trigger('click')
    expect(btn.attributes('aria-expanded')).toBe('false')
    w.unmount()
  })

  const two = [
    { ...revs[0]!, message: 'First\n\nbody one' },
    { ...revs[1]!, message: 'Second\n\nbody two' },
  ]
  const shown = (w: ReturnType<typeof mount>, text: string) =>
    (w.findAll('pre').find((p) => p.text() === text)!.element as HTMLElement).style.display !==
    'none'

  it('toggles two commits independently', async () => {
    const w = mount(PynHistory, { props: { revisions: two }, attachTo: document.body })
    const [a, b] = w.findAll('button[aria-expanded]')
    expect(a!.attributes('aria-controls')).not.toBe(b!.attributes('aria-controls'))
    await b!.trigger('click')
    expect(shown(w, 'body one')).toBe(false)
    expect(shown(w, 'body two')).toBe(true)
    await a!.trigger('click')
    await b!.trigger('click')
    expect(shown(w, 'body one')).toBe(true)
    expect(shown(w, 'body two')).toBe(false)
    w.unmount()
  })

  it('keeps the open state on its commit when a commit is added in front', async () => {
    const w = mount(PynHistory, { props: { revisions: two }, attachTo: document.body })
    await w.findAll('button[aria-expanded]')[1]!.trigger('click')
    const added = { ...rev(9, '2026-10-08T15:00:00Z'), message: 'Third\n\nbody three' }
    await w.setProps({ revisions: [added, ...two] })
    expect(shown(w, 'body two')).toBe(true)
    expect(shown(w, 'body one')).toBe(false)
    expect(shown(w, 'body three')).toBe(false)
    const open = w.findAll('button[aria-expanded="true"]')
    expect(open).toHaveLength(1)
    expect(open[0]!.attributes('aria-label')).toBe('Description of Second')
    w.unmount()
  })

  it('gives a legacy revision with a spaced path a valid id that aria-controls resolves', () => {
    const legacy = { ...revs[0]!, path: 'My Docs/a b.md', message: 'Subject\n\nDetail' }
    const w = mount(PynHistory, { props: { revisions: [legacy] }, attachTo: document.body })
    const id = w.find('button[aria-expanded]').attributes('aria-controls')!
    expect(id).not.toMatch(/\s|\//)
    expect(document.getElementById(id)?.textContent).toBe('Detail')
    w.unmount()
  })
})

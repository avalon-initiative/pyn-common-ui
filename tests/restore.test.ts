import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { PynFileView, PynHistory, PynRestoreAction } from '../src'
import type { Revision } from '../src'
import { fileEntry, lockedEntry } from '../src/stories/file-data'
import { now } from '../src/stories/landing-data'

const mounted: ReturnType<typeof mount>[] = []
afterEach(() => mounted.splice(0).forEach((w) => w.unmount()))
const track = <T extends ReturnType<typeof mount>>(w: T): T => {
  mounted.push(w)
  return w
}

const C = 'a'.repeat(64)
const rev = (id: number, over: Partial<Revision> = {}): Revision => ({
  id,
  path: 'Content/Main.umap',
  author: 'alice',
  message: `m${id}`,
  created_at: `2026-10-0${id}T10:00:00Z`,
  commit: C.replace(/a/g, String(id)),
  mode: 'exclusive',
  ...over,
})
const history = [rev(3), rev(2), rev(1)]
const dialog = () => document.querySelector('[role=dialog]')
const button = (label: string) =>
  [...(dialog()?.querySelectorAll('button') ?? [])].find((b) => b.textContent?.trim() === label)

describe('PynRestoreAction', () => {
  const make = (props = {}) =>
    track(
      mount(PynRestoreAction, {
        attachTo: document.body,
        props: { path: 'Content/Main.umap', mode: 'exclusive', me: 'alice', now, ...props },
      }),
    )

  it('asks first and says the current version stays and the restored one is newest', async () => {
    const w = make({ version: '2222222' })
    expect(dialog()).toBeNull()
    await w.find('[data-restore]').trigger('click')
    const text = dialog()!.textContent!
    expect(text).toContain('Content/Main.umap at 2222222')
    expect(text).toContain('current version stays in the history')
    expect(text).toContain('restored one becomes the newest')
    expect(w.emitted('restore')).toBeUndefined()
    button('Restore this version')!.click()
    expect(w.emitted('restore')).toHaveLength(1)
  })

  it('says the lock is taken first on a free exclusive path', async () => {
    const w = make()
    await w.find('[data-restore]').trigger('click')
    expect(dialog()!.querySelector('[data-restore-lock]')!.textContent).toContain(
      'released after it',
    )
  })

  it('names who holds the lock and turns the action off', async () => {
    const lock = { path: 'Content/Main.umap', owner: 'bob', expires_at: '2026-10-08T15:00:00Z' }
    const w = make({ lock })
    await w.find('[data-restore]').trigger('click')
    expect(dialog()!.querySelector('[data-restore-blocked]')!.textContent).toContain('bob holds')
    const confirm = button('Restore this version') as HTMLButtonElement
    expect(confirm.disabled).toBe(true)
    confirm.click()
    expect(w.emitted('restore')).toBeUndefined()
  })

  it('does not mention a lock for a shared path, or one the viewer holds', async () => {
    const shared = make({ mode: 'shared' })
    await shared.find('[data-restore]').trigger('click')
    expect(dialog()!.querySelector('[data-restore-lock]')).toBeNull()
    shared.unmount()
    mounted.pop()
    const own = make({ lock: { path: 'x', owner: 'alice', expires_at: '2026-10-08T15:00:00Z' } })
    await own.find('[data-restore]').trigger('click')
    expect(dialog()!.querySelector('[data-restore-lock]')!.textContent).toContain(
      'released after the restore',
    )
  })

  it('shows busy and error states', async () => {
    const w = make({ busy: true })
    expect((w.find('[data-restore]').element as HTMLButtonElement).disabled).toBe(true)
    await w.setProps({ busy: false, error: 'Could not restore.' })
    await w.find('[data-restore]').trigger('click')
    expect(dialog()!.querySelector('[role=alert]')!.textContent).toBe('Could not restore.')
  })

  it('closes when a restore ends without an error', async () => {
    const w = make()
    await w.find('[data-restore]').trigger('click')
    await w.setProps({ busy: true })
    expect(dialog()).not.toBeNull()
    await w.setProps({ busy: false })
    expect(dialog()).toBeNull()
  })
})

describe('PynHistory restore', () => {
  const make = (props = {}) =>
    track(
      mount(PynHistory, {
        attachTo: document.body,
        props: { revisions: history, path: 'Content/Main.umap', now, ...props },
      }),
    )

  it('offers nothing unless the app allows it', () => {
    expect(make().find('[data-restore]').exists()).toBe(false)
  })

  it('offers Restore this version on the rows the app allows and emits the revision', async () => {
    const w = make({ restorable: (r: Revision) => r.id !== 3, me: 'alice' })
    const buttons = w.findAll('[data-restore]')
    expect(buttons).toHaveLength(2)
    await buttons[0]!.trigger('click')
    expect(dialog()!.textContent).toContain('at 2222222')
    button('Restore this version')!.click()
    expect(w.emitted('restore')![0]).toEqual([history[1]])
  })

  it('offers it per changed path in the Changed files dialog', async () => {
    const w = make({ path: undefined, restorable: () => true, me: 'alice' })
    expect(w.findAll('[data-restore]')).toHaveLength(0)
    await w.findAll('[data-changed-files]')[1]!.trigger('click')
    const restore = dialog()!.querySelector<HTMLElement>('[data-restore]')!
    restore.focus()
    restore.click()
    await flushPromises()
    const dialogs = () => [...document.querySelectorAll<HTMLElement>('[role=dialog]')]
    expect(dialogs()).toHaveLength(2)
    dialogs()[1]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await flushPromises()
    expect(dialogs()).toHaveLength(1)
    expect(document.activeElement).toBe(restore)
    restore.click()
    await flushPromises()
    const confirm = [...dialogs()[1]!.querySelectorAll('button')].find(
      (b) => b.textContent!.trim() === 'Restore this version',
    )!
    confirm.click()
    expect(w.emitted('restore')![0]).toEqual([history[1]])
  })

  it('passes the lock of the path to the dialog', async () => {
    const w = make({
      restorable: () => true,
      restoreLock: () => ({
        path: 'Content/Main.umap',
        owner: 'bob',
        expires_at: '2026-10-08T15:00:00Z',
      }),
      me: 'alice',
    })
    await w.find('[data-restore]').trigger('click')
    expect(dialog()!.textContent).toContain('bob holds the lock')
  })
})

describe('PynFileView restore', () => {
  const make = (props = {}) =>
    track(
      mount(PynFileView, {
        attachTo: document.body,
        props: {
          owner: 'acme',
          name: 'castle',
          path: fileEntry.path,
          entry: fileEntry,
          body: { kind: 'binary' },
          me: 'jamie',
          now,
          ...props,
        },
      }),
    )

  it('shows the action only when the app says the version may be restored', async () => {
    expect(make().find('[data-restore]').exists()).toBe(false)
    const w = make({ restorable: true, version: '3f9a1c0' })
    await w.find('[data-restore]').trigger('click')
    expect(dialog()!.textContent).toContain('at 3f9a1c0')
    button('Restore this version')!.click()
    expect(w.emitted('restore')).toHaveLength(1)
  })

  it('tells who holds the lock of an exclusive file', async () => {
    const w = make({ restorable: true, path: lockedEntry.path, entry: lockedEntry })
    await w.find('[data-restore]').trigger('click')
    expect(dialog()!.textContent).toContain('bob holds the lock')
    expect((button('Restore this version') as HTMLButtonElement).disabled).toBe(true)
  })
})

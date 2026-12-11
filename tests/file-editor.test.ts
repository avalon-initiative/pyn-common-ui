import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import { afterEach, describe, expect, it } from 'vitest'
import { PynFileBar, PynFileEditor, PynFileView, PynPolicyPreview, PynTextEditor } from '../src'
import { suggestedBranch } from '../src/state/file-editor.state'
import { indentEdit, indentUnit } from '../src/state/text-editor.state'
import { fileEntry, lockedEntry } from '../src/stories/file-data'
import type { FileBody } from '../src/types/blob.types'
import { editorPreview, mineLock, now, otherLock } from '../src/stories/file-editor-data'

const mounted: ReturnType<typeof mount>[] = []
const make = ((c: object, o: object) => {
  const w = mount(c as never, { attachTo: document.body, ...o })
  mounted.push(w)
  return w
}) as typeof mount
afterEach(() => mounted.splice(0).forEach((w) => w.unmount()))

const base = {
  owner: 'o',
  name: 'n',
  path: 'src/a.ts',
  branch: 'main',
  text: 'a\n',
  dirty: true,
  me: 'jamie',
  now,
}
const editor = (props: object = {}) => make(PynFileEditor, { props: { ...base, ...props } })
type Editor = ReturnType<typeof editor>

const find = (w: Editor, s: string) => w.find(s)
const body = <T extends Element = HTMLElement>(s: string) => document.body.querySelector<T>(s)
const disabled = (w: Editor) => find(w, '[data-start-commit]').attributes('disabled') !== undefined
async function openDialog(w: Editor) {
  await find(w, '[data-start-commit]').trigger('click')
}
async function type(label: string, value: string) {
  const el = [...document.body.querySelectorAll('label')].find((l) =>
    l.textContent!.trim().startsWith(label),
  )!
  const input = document.getElementById(el.htmlFor) as HTMLInputElement
  input.value = value
  input.dispatchEvent(new Event('input'))
  await nextTick()
}
async function submit() {
  body<HTMLFormElement>('[role=dialog] form')!.dispatchEvent(
    new Event('submit', { cancelable: true }),
  )
  await nextTick()
}
const press = (el: Element, key: string, init: KeyboardEventInit = {}) => {
  const e = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init })
  el.dispatchEvent(e)
  return e.defaultPrevented
}

describe('indentation', () => {
  it('follows the file and defaults to two spaces', () => {
    expect(indentUnit('a\n    b\n        c')).toBe('    ')
    expect(indentUnit('a\n\tb\n\tc')).toBe('\t')
    expect(indentUnit('a')).toBe('  ')
  })

  it('inserts at the caret and shifts selected lines', () => {
    expect(indentEdit('ab', 1, 1, '  ', false)).toMatchObject({ insert: '  ', start: 3 })
    expect(indentEdit('a\n\nb', 0, 4, '  ', false)).toMatchObject({ insert: '  a\n\n  b' })
    expect(indentEdit('  a\n  b\nc', 2, 8, '  ', true)).toMatchObject({
      insert: 'a\nb',
      from: 0,
      to: 7,
      start: 0,
    })
    expect(indentEdit('a', 0, 0, '  ', true)).toBeNull()
  })

  it('suggests the first free patch branch', () => {
    expect(suggestedBranch('jamie', ['jamie-patch-1'])).toBe('jamie-patch-2')
    expect(suggestedBranch(undefined, [])).toBe('edit-patch-1')
  })
})

describe('PynTextEditor', () => {
  const surface = (props: object) => {
    const w = make(PynTextEditor, { props: { text: 'a\n\tb', ...props } })
    return { w, area: w.find('textarea').element as HTMLTextAreaElement }
  }

  it('indents on Tab and lets Escape or Ctrl+M give Tab back to focus', async () => {
    const { w, area } = surface({ tabIndents: true })
    area.setSelectionRange(1, 1)
    expect(press(area, 'Tab')).toBe(true)
    expect(w.emitted('update:text')).toEqual([['a\t\n\tb']])
    press(area, 'Escape')
    press(area, 'Shift', { shiftKey: true })
    expect(press(area, 'Tab', { shiftKey: true })).toBe(false)
    expect(press(area, 'Tab')).toBe(true)
    press(area, 'm', { ctrlKey: true })
    await nextTick()
    expect(press(area, 'Tab')).toBe(false)
    expect(w.find('[data-keys]').text()).toContain('Tab moves focus')
    expect(area.getAttribute('aria-describedby')).toContain('-keys')
  })

  it('leaves Tab alone when read only or not asked to indent', () => {
    expect(press(surface({ tabIndents: true, readonly: true }).area, 'Tab')).toBe(false)
    expect(press(surface({}).area, 'Tab')).toBe(false)
  })

  it('keeps CRLF endings through an edit', async () => {
    const { w } = surface({ text: 'a\r\nb\r\n' })
    await w.find('textarea').setValue('a\nbb\n')
    expect(w.emitted('update:text')).toEqual([['a\r\nbb\r\n']])
  })

  it.each([
    ['a changed line', 'a\r\nb\nc\rd', 'a\nbb\nc\nd', 'a\r\nbb\nc\rd'],
    ['a new line', 'a\r\nb\n', 'a\n\nb\n', 'a\r\n\r\nb\n'],
    ['a split line', 'a\nbc\r\nd\n', 'a\nb\nc\nd\n', 'a\nb\nc\r\nd\n'],
    ['joined lines', 'a\r\nb\nc\r\n', 'ab\nc\n', 'ab\nc\r\n'],
    ['indented lines', 'a\rb\r\nc\n', '  a\n  b\nc\n', '  a\r  b\r\nc\n'],
    ['a trailing break', 'a\r\nb', 'a\nb\n', 'a\r\nb\r\n'],
  ])('keeps the other line endings of a mixed file after %s', async (_, from, typed, to) => {
    const { w, area } = surface({ text: from })
    await w.find('textarea').setValue(typed)
    expect(w.emitted('update:text')).toEqual([[to]])
    await w.setProps({ text: to })
    expect(area.value).toBe(typed)
  })
})

describe('PynFileEditor commit', () => {
  it('commits directly with a default message', async () => {
    const w = editor()
    await openDialog(w)
    await submit()
    expect(w.emitted('commit')).toEqual([
      [
        {
          text: 'a\n',
          message: 'Update a.ts',
          description: '',
          fullMessage: 'Update a.ts',
          target: 'direct',
        },
      ],
    ])
  })

  it('joins the description and proposes a checked branch name', async () => {
    const w = editor({ branches: ['main', 'jamie-patch-1'] })
    await openDialog(w)
    await type('Commit message', ' Fix it ')
    await type('Description', 'Why.')
    const radio = body<HTMLInputElement>('[role=dialog] input[value=branch]')!
    radio.checked = true
    radio.dispatchEvent(new Event('change'))
    await nextTick()
    await type('New branch name', 'main')
    expect(body('[role=dialog]')!.textContent).toContain('already exists')
    await submit()
    expect(w.emitted('commit')).toBeUndefined()
    await type('New branch name', 'fix/it')
    await submit()
    expect(w.emitted('commit')![0]![0]).toMatchObject({
      fullMessage: 'Fix it\n\nWhy.',
      target: 'branch',
      branch: 'fix/it',
    })
  })

  it('forces a new branch and says why when direct commits are blocked', async () => {
    const w = editor({ directBlocked: 'main needs a pull request.' })
    await openDialog(w)
    expect(body<HTMLInputElement>('input[value=direct]')!.disabled).toBe(true)
    expect(body<HTMLInputElement>('input[value=branch]')!.checked).toBe(true)
    expect(body('[role=dialog]')!.textContent).toContain('main needs a pull request.')
    await submit()
    expect(w.emitted('commit')![0]![0]).toMatchObject({
      target: 'branch',
      branch: 'jamie-patch-1',
    })
  })

  it('cannot commit unchanged, frozen, or blocked without a branch', () => {
    expect(disabled(editor({ dirty: false }))).toBe(true)
    expect(disabled(editor({ readonlyReason: 'Read only.' }))).toBe(true)
    const w = editor({ directBlocked: 'Blocked.', canBranch: false })
    expect(disabled(w)).toBe(true)
    expect(w.find('textarea').attributes('readonly')).toBeDefined()
  })

  it('opens the dialog on Ctrl+S', async () => {
    const w = editor()
    press(w.find('textarea').element, 's', { ctrlKey: true })
    await nextTick()
    expect(body('[role=dialog]')).not.toBeNull()
  })
})

describe('PynFileEditor lock', () => {
  const exclusive = (props: object) => editor({ mode: 'exclusive', ...props })

  it('names another holder and stays read only', () => {
    const w = exclusive({ lock: otherLock })
    expect(w.find('[data-notice=held]').text()).toContain('bob holds the lock')
    expect(w.find('textarea').attributes('readonly')).toBeDefined()
    expect(disabled(w)).toBe(true)
  })

  it('waits while the lock is taken, then commits under it', async () => {
    const w = exclusive({ locking: true })
    expect(w.find('[data-notice=locking]').exists()).toBe(true)
    expect(disabled(w)).toBe(true)
    await w.setProps({ locking: false, lock: mineLock })
    expect(w.find('[data-notice=mine]').text()).toContain('Committing releases it')
    expect(disabled(w)).toBe(false)
  })

  it('offers to take a missing or lapsed lock and keeps the text editable', async () => {
    const w = exclusive({ lock: null })
    expect(w.find('textarea').attributes('readonly')).toBeUndefined()
    expect(disabled(w)).toBe(true)
    await w.find('[data-take-lock]').trigger('click')
    expect(w.emitted('takeLock')).toHaveLength(1)
    await w.setProps({ lock: { ...mineLock, expires_at: now.toISOString() } })
    expect(w.find('[data-notice=unlocked]').exists()).toBe(true)
  })
})

describe('PynFileEditor leaving and problems', () => {
  it('confirms before discarding edits', async () => {
    const w = editor()
    await w.find('[data-cancel]').trigger('click')
    expect(w.emitted('cancel')).toBeUndefined()
    const discard = [...document.body.querySelectorAll('button')].find(
      (b) => b.textContent!.trim() === 'Discard changes',
    )!
    discard.click()
    expect(w.emitted('cancel')).toHaveLength(1)
    const clean = editor({ dirty: false })
    await clean.find('[data-cancel]').trigger('click')
    expect(clean.emitted('cancel')).toHaveLength(1)
  })

  it('warns before the tab closes only with unsaved edits', async () => {
    const w = editor()
    const unload = () => {
      const e = new Event('beforeunload', { cancelable: true })
      window.dispatchEvent(e)
      return e.defaultPrevented
    }
    expect(unload()).toBe(true)
    await w.setProps({ dirty: false })
    expect(unload()).toBe(false)
  })

  it('closes the dialog on a stale base and confirms the reload', async () => {
    const w = editor()
    await openDialog(w)
    await w.setProps({ problem: { kind: 'stale_base' } })
    await nextTick()
    expect(w.find('[data-problem]').text()).toContain('changed while you were editing')
    await w.find('[data-reload]').trigger('click')
    expect(w.emitted('reload')).toBeUndefined()
    await w.find('[data-dismiss]').trigger('click')
    expect(w.emitted('dismiss')).toHaveLength(1)
  })

  it('keeps the dialog open on other failures', async () => {
    const w = editor()
    await openDialog(w)
    await w.setProps({ problem: { kind: 'error', message: 'Server is busy.' } })
    expect(body('[data-form-problem]')!.textContent).toContain('Server is busy.')
  })

  it('shows loading and load failures instead of the text', () => {
    expect(editor({ loading: true }).find('textarea').exists()).toBe(false)
    const failed = editor({ loadError: 'Gone.' })
    expect(failed.find('[role=alert]').text()).toBe('Gone.')
    expect(disabled(failed)).toBe(true)
  })
})

describe('PynFileEditor preview', () => {
  const tab = async (w: Editor, value: string) => {
    await w.find(`input[value=${value}]`).setValue()
    await nextTick()
  }

  it('renders markdown and offers no tab for other files', async () => {
    expect(editor().find('input[value=preview]').exists()).toBe(false)
    const w = editor({ path: 'a.md', text: '# Title' })
    await tab(w, 'preview')
    expect(w.find('[data-markdown] h1').text()).toBe('Title')
    expect(w.emitted('preview')).toBeUndefined()
  })

  it('commits the policy only after its preview was shown for this text', async () => {
    const w = editor({ path: '.pyn/pyn.toml' })
    await openDialog(w)
    expect(body('[role=dialog]')).toBeNull()
    expect(w.emitted('preview')).toEqual([['a\n']])
    await w.setProps({ policyPreview: editorPreview })
    const preview = w.findComponent(PynPolicyPreview)
    expect(preview.text()).toContain('become exclusive')
    expect(preview.text()).not.toContain('Save policy')
    await openDialog(w)
    expect(body('[role=dialog]')).not.toBeNull()
  })

  it('asks again after the text changes and returns to the text on invalid rules', async () => {
    const w = editor({ path: '.pyn/pyn.toml' })
    await tab(w, 'preview')
    await w.setProps({ policyPreview: editorPreview })
    await tab(w, 'edit')
    await w.setProps({ text: 'b\n' })
    await openDialog(w)
    expect(w.emitted('preview')).toEqual([['a\n'], ['b\n']])
    await w.setProps({ problem: { kind: 'invalid_rules', message: 'Bad.' } })
    await nextTick()
    expect(w.find<HTMLInputElement>('input[value=edit]').element.checked).toBe(true)
  })
})

describe('the pencil', () => {
  const repo = { owner: 'o', name: 'n', me: 'jamie', now }

  it('emits edit, and is disabled with the holder named', async () => {
    const w = make(PynFileBar, { props: { ...repo, entry: fileEntry, editable: true } })
    await w.find('[data-edit]').trigger('click')
    expect(w.emitted('edit')).toHaveLength(1)
    const held = make(PynFileBar, { props: { ...repo, entry: lockedEntry, editable: true } })
    expect(held.find('[data-edit]').attributes('disabled')).toBeDefined()
    expect(held.find('[data-edit-blocked]').text()).toContain('bob holds the lock')
  })

  it('is disabled at the lock limit unless the lock is already yours', () => {
    const lockLimit = { limit: 1, held: [{ path: 'x' }] }
    const props = { ...repo, editable: true, lockLimit }
    const free = make(PynFileBar, { props: { ...props, entry: { ...lockedEntry, lock: null } } })
    expect(free.find('[data-edit]').attributes('disabled')).toBeDefined()
    const own = { ...lockedEntry.lock!, owner: 'jamie' }
    const held = make(PynFileBar, { props: { ...props, entry: { ...lockedEntry, lock: own } } })
    expect(held.find('[data-edit]').attributes('disabled')).toBeUndefined()
  })

  it.each([
    [{ kind: 'code', text: 'x', language: null }, true],
    [{ kind: 'empty' }, true],
    [{ kind: 'binary' }, false],
    [{ kind: 'large' }, false],
    [null, false],
  ])('shows on a text body only: %o', (fileBody, shown) => {
    const w = make(PynFileView, {
      props: {
        ...repo,
        path: fileEntry.path,
        entry: fileEntry,
        body: fileBody as FileBody | null,
        editable: true,
      },
    })
    expect(w.find('[data-edit]').exists()).toBe(shown)
  })
})

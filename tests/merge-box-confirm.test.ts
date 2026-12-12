import { mount } from '@vue/test-utils'
import { flushPromises } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PynMergeBox } from '../src'
import {
  conflictCommands,
  hasUnknownMode,
  isBinarySharedConflict,
  isExclusiveConflict,
} from '../src/state/pull-request.state'
import { now } from '../src/stories/landing-data'
import {
  binaryConflictPull,
  conflictedPull,
  mergedPull,
  openPull,
} from '../src/stories/pull-request-data'

const mounted: ReturnType<typeof mount>[] = []
const make = (props: Partial<InstanceType<typeof PynMergeBox>['$props']>) => {
  const w = mount(PynMergeBox, {
    attachTo: document.body,
    props: { pull: openPull, me: 'jamie', now, ...props },
  })
  mounted.push(w as never)
  return w
}
afterEach(() => {
  mounted.splice(0).forEach((w) => w.unmount())
  vi.unstubAllGlobals()
})

describe('PynMergeBox confirm step', () => {
  it('asks before merging and moves focus to the step', async () => {
    const w = make({ mergeMessage: 'Merge castle' })
    expect(w.find('[data-confirm]').exists()).toBe(false)
    await w.find('[data-merge]').trigger('click')
    expect(w.find('[data-confirm]').attributes('aria-label')).toBe('Confirm merge')
    expect(w.find('[data-message]').text()).toContain('Merge castle')
    expect(document.activeElement).toBe(w.find('[data-confirm-merge]').element)
    expect(w.emitted('merge')).toBeUndefined()
  })

  it('merges on Confirm merge with the chosen method', async () => {
    const w = make({ method: 'never' })
    await w.find('[data-merge]').trigger('click')
    await w.find('[data-confirm-merge]').trigger('submit')
    expect(w.emitted('merge')![0]).toEqual(['never', undefined])
    expect(w.find('[data-confirm]').exists()).toBe(false)
  })

  it('edits the message and sends it, focusing the field first', async () => {
    const w = make({ mergeMessage: 'Merge castle', messageEditable: true })
    await w.find('[data-merge]').trigger('click')
    const field = w.find('[data-confirm] textarea')
    expect(document.activeElement).toBe(field.element)
    expect((field.element as HTMLTextAreaElement).value).toBe('Merge castle')
    await field.setValue('  Castle level  ')
    await w.find('[data-confirm]').trigger('submit')
    expect(w.emitted('merge')![0]).toEqual(['allow', 'Castle level'])
  })

  it('cancels with Escape or Cancel and returns focus to Merge', async () => {
    const w = make({})
    await w.find('[data-merge]').trigger('click')
    await w.find('[data-confirm]').trigger('keydown', { key: 'Escape' })
    expect(w.find('[data-confirm]').exists()).toBe(false)
    expect(document.activeElement).toBe(w.find('[data-merge]').element)
    expect(w.emitted('merge')).toBeUndefined()

    await w.find('[data-merge]').trigger('click')
    await w.find('[data-cancel-merge]').trigger('click')
    expect(w.find('[data-confirm]').exists()).toBe(false)
    expect(document.activeElement).toBe(w.find('[data-merge]').element)
  })

  it('closes when the merge becomes blocked', async () => {
    const w = make({})
    await w.find('[data-merge]').trigger('click')
    await w.setProps({ pull: conflictedPull })
    expect(w.find('[data-confirm]').exists()).toBe(false)
  })
})

describe('PynMergeBox branch cleanup', () => {
  it('offers Delete branch after a merge, then Restore branch', async () => {
    const w = make({ pull: mergedPull, canDeleteBranch: true })
    expect(w.find('[data-restore-branch]').exists()).toBe(false)
    await w.find('[data-delete-branch]').trigger('click')
    expect(w.emitted('deleteBranch')).toHaveLength(1)
    await w.setProps({ branchDeleted: true })
    expect(w.find('[data-branch-deleted]').text()).toContain(mergedPull.head)
    expect(w.find('[data-delete-branch]').exists()).toBe(false)
    await w.find('[data-restore-branch]').trigger('click')
    expect(w.emitted('restoreBranch')).toHaveLength(1)
  })

  it('stays out unless allowed, and while busy is aria-disabled and ignores clicks', async () => {
    const w = make({ pull: mergedPull })
    expect(w.find('[data-delete-branch]').exists()).toBe(false)
    await w.setProps({ canDeleteBranch: true, branchBusy: true })
    const button = w.find('[data-delete-branch]')
    expect(button.attributes('aria-disabled')).toBe('true')
    expect(button.attributes('disabled')).toBeUndefined()
    await button.trigger('click')
    expect(w.emitted('deleteBranch')).toBeUndefined()
  })

  it('keeps focus through the busy step of a real delete', async () => {
    const w = make({ pull: mergedPull, canDeleteBranch: true })
    const button = w.find('[data-delete-branch]').element as HTMLElement
    button.focus()
    await w.find('[data-delete-branch]').trigger('click')
    await w.setProps({ branchBusy: true })
    expect(document.activeElement).toBe(button)
    await w.setProps({ branchBusy: false, branchDeleted: true })
    expect(document.activeElement).toBe(w.find('[data-restore-branch]').element)
  })

  it('shows the branch error', () => {
    const w = make({ pull: mergedPull, canDeleteBranch: true, branchError: 'Protected' })
    expect(w.find('[role=alert]').text()).toBe('Protected')
  })
})

describe('PynMergeBox confirm step lifecycle', () => {
  const open = async (props: object = {}) => {
    const w = make(props)
    await w.find('[data-merge]').trigger('click')
    return w
  }

  it.each([
    ['number', { number: 99 }],
    ['head', { head: 'other' }],
    ['base', { base: 'dev' }],
    ['commits', { commits: 9 }],
  ])('closes when the %s changes', async (_, change) => {
    const w = await open()
    await w.setProps({ pull: { ...openPull, ...change } })
    expect(w.find('[data-confirm]').exists()).toBe(false)
  })

  it('closes when a known head commit moves, but not when it first becomes known', async () => {
    const w = await open()
    await w.setProps({ pull: { ...openPull, head_commit: 'a' } })
    expect(w.find('[data-confirm]').exists()).toBe(true)
    await w.setProps({ pull: { ...openPull, head_commit: 'b' } })
    expect(w.find('[data-confirm]').exists()).toBe(false)
  })

  it('closes instead of resetting when Merge is clicked with the step open', async () => {
    const w = await open({ messageEditable: true, mergeMessage: 'one' })
    expect(w.find('[data-merge]').attributes('aria-expanded')).toBe('true')
    await w.find('[data-confirm] textarea').setValue('typed')
    await w.find('[data-merge]').trigger('click')
    expect(w.find('[data-confirm]').exists()).toBe(false)
    expect(w.find('[data-merge]').attributes('aria-expanded')).toBe('false')
  })

  it('closes when canMerge turns false, and puts focus on the status when Merge is gone', async () => {
    const w = await open()
    await w.setProps({ canMerge: false })
    await flushPromises()
    expect(w.find('[data-confirm]').exists()).toBe(false)
    expect(document.activeElement).toBe(w.find('[data-status]').element)
  })

  it('returns focus to Merge when it closes by itself and Merge stays', async () => {
    const w = await open({ pull: { ...openPull, head_commit: 'a' } })
    await w.setProps({ pull: { ...openPull, head_commit: 'b' } })
    await flushPromises()
    expect(document.activeElement).toBe(w.find('[data-merge]').element)
  })

  it('disables Confirm while busy and refuses to merge', async () => {
    const w = await open()
    await w.setProps({ busy: true })
    expect(w.find('[data-confirm-merge]').attributes('disabled')).toBeDefined()
    await w.find('[data-confirm]').trigger('submit')
    expect(w.emitted('merge')).toBeUndefined()
  })

  it('ignores a repeated Enter, and a second submit', async () => {
    const w = await open()
    const repeat = new KeyboardEvent('keydown', {
      key: 'Enter',
      repeat: true,
      cancelable: true,
      bubbles: true,
    })
    w.find('[data-confirm-merge]').element.dispatchEvent(repeat)
    expect(repeat.defaultPrevented).toBe(true)
    expect(w.emitted('merge')).toBeUndefined()
    await w.find('[data-confirm]').trigger('submit')
    expect(w.find('[data-confirm]').exists()).toBe(false)
    expect(w.emitted('merge')).toHaveLength(1)
  })

  it('keeps the submit from reaching an outer form', async () => {
    let outer = 0
    const w = make({ messageEditable: true })
    w.element.addEventListener('submit', () => outer++)
    await w.find('[data-merge]').trigger('click')
    await w.find('[data-confirm]').trigger('submit')
    expect(outer).toBe(0)
  })

  it('follows a changed mergeMessage until the person edits it', async () => {
    const w = await open({ messageEditable: true, mergeMessage: 'one' })
    const field = () => w.find('[data-confirm] textarea').element as HTMLTextAreaElement
    await w.setProps({ mergeMessage: 'two' })
    expect(field().value).toBe('two')
    await w.find('[data-confirm] textarea').setValue('mine')
    await w.setProps({ mergeMessage: 'three' })
    expect(field().value).toBe('mine')
  })

  it('sends undefined for a cleared message, and has no message for fast-forward only', async () => {
    const w = await open({ messageEditable: true, mergeMessage: 'one' })
    await w.find('[data-confirm] textarea').setValue('  ')
    await w.find('[data-confirm]').trigger('submit')
    expect(w.emitted('merge')![0]).toEqual(['allow', undefined])

    const ff = await open({ messageEditable: true, mergeMessage: 'one', method: 'only' })
    expect(ff.find('[data-confirm] textarea').exists()).toBe(false)
    expect(ff.find('[data-message]').exists()).toBe(false)
    await ff.find('[data-confirm]').trigger('submit')
    expect(ff.emitted('merge')![0]).toEqual(['only', undefined])
  })
})

describe('PynMergeBox branch button', () => {
  it('keeps focus on the same button when Delete branch becomes Restore branch', async () => {
    const w = make({ pull: mergedPull, canDeleteBranch: true })
    const button = w.find('[data-delete-branch]')
    ;(button.element as HTMLElement).focus()
    await w.setProps({ branchDeleted: true })
    expect(document.activeElement).toBe(w.find('[data-restore-branch]').element)
  })

  it('keeps the status region mounted and changes its text', async () => {
    const w = make({ pull: mergedPull, canDeleteBranch: true })
    const region = w.find('[data-branch-deleted]').element
    expect(region.textContent?.trim()).toBe('')
    await w.setProps({ branchDeleted: true })
    expect(w.find('[data-branch-deleted]').element).toBe(region)
    expect(region.textContent).toContain('was deleted')
  })
})

describe('PynMergeBox conflicts', () => {
  const copied = async (w: ReturnType<typeof make>) => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    const blocks = w.findAll('[data-conflict-help] pre')
    const out: string[] = []
    for (const [i] of blocks.entries()) {
      await w.findAll('[data-conflict-help] button[aria-label^="Copy"]')[i]!.trigger('click')
      await flushPromises()
      out.push(writeText.mock.calls.at(-1)![0] as string)
    }
    return out
  }

  it('gives one block per step, none holding both a stage and a commit', async () => {
    const w = make({ pull: binaryConflictPull })
    const blocks = await copied(w)
    expect(blocks).toEqual([
      ['pyn fetch', `pyn switch ${binaryConflictPull.head}`].join('\n'),
      ['pyn pull', 'pyn merge origin/main'].join('\n'),
      [
        'pyn add art/castle_wall.png',
        'pyn add levels/castle.tscn',
        'pyn add Content/Maps/Arena.umap',
      ].join('\n'),
      ['pyn lock Content/Maps/Arena.umap', 'pyn commit', 'pyn push'].join('\n'),
    ])
    for (const text of blocks) {
      expect(/pyn add/.test(text) && /pyn commit/.test(text)).toBe(false)
      expect(/pyn switch/.test(text) && /pyn (pull|merge)/.test(text)).toBe(false)
    }
    expect(w.findAll('[data-conflict-help] ol > li')).toHaveLength(4)
  })

  it('collapses the help and says to resolve each file, with --ours and --theirs', () => {
    const w = make({ pull: binaryConflictPull })
    const help = w.find('[data-conflict-help]')
    expect(help.attributes('open')).toBeUndefined()
    expect(help.text()).toContain('Resolve on the command line')
    const step = help.find('[data-resolve-step]').text()
    expect(step).toContain('pyn checkout --ours -- <path>')
    expect(step).toContain('pyn checkout --theirs -- <path>')
    expect(step).toContain('A staged file counts as resolved')
    expect(help.findAll('pre')).toHaveLength(4)
  })

  it('says an exclusive file needs pyn lock only while a mode is unknown', () => {
    const unknown = make({ pull: conflictedPull }).find('[data-conclude-step]').text()
    expect(unknown).toContain('pyn lock <path>')
    const known = make({
      pull: { ...conflictedPull, conflicts: [{ path: 'a.txt', kind: 'content', mode: 'shared' }] },
    })
    expect(known.find('[data-conclude-step]').text()).not.toContain('pyn lock <path>')
  })

  it('treats a conversion conflict as exclusive', () => {
    const c = { path: 'x.umap', kind: 'exclusive_conversion' }
    expect(isExclusiveConflict(c)).toBe(true)
    expect(hasUnknownMode(c)).toBe(false)
    expect(hasUnknownMode({ path: 'x', kind: 'content' })).toBe(true)
    expect(conflictCommands({ base: 'main', head: 'h', conflicts: [c] }).conclude).toContain(
      'pyn lock x.umap',
    )
  })

  it('notes a binary file in a shared path only, with a link to the policy', () => {
    const w = make({ pull: binaryConflictPull, policyHref: '/policy' })
    const notes = w.findAll('[data-binary-note]')
    expect(notes).toHaveLength(1)
    expect(notes[0]!.text()).toContain("can't be merged")
    expect(notes[0]!.find('a').attributes('href')).toBe('/policy')
    expect(w.findAll('[data-conflict]')[0]!.text()).toContain('Shared')
  })

  it('reads the server kind binary as binary, and has no note without the data', () => {
    expect(isBinarySharedConflict({ path: 'x', kind: 'binary', mode: 'shared' })).toBe(true)
    expect(
      isBinarySharedConflict({ path: 'x', kind: 'binary', binary: false, mode: 'shared' }),
    ).toBe(false)
    const w = make({ pull: conflictedPull })
    expect(w.find('[data-binary-note]').exists()).toBe(false)
  })

  it('quotes paths for the shell and prefixes ./ where - or : would be read as an option or pathspec', () => {
    const cmds = conflictCommands({
      base: 'main',
      head: 'a b',
      conflicts: [
        { path: "it's.png", kind: 'binary', mode: 'exclusive' },
        { path: '-x.png', kind: 'content', mode: 'exclusive' },
        { path: ':y.png', kind: 'content' },
      ],
    })
    expect(cmds.switch[1]).toBe("pyn switch 'a b'")
    expect(cmds.stage).toEqual(["pyn add 'it'\\''s.png'", 'pyn add ./-x.png', 'pyn add ./:y.png'])
    expect(cmds.conclude).toEqual([
      "pyn lock 'it'\\''s.png'",
      'pyn lock ./-x.png',
      'pyn commit',
      'pyn push',
    ])
  })
})

import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { PynMergeBox } from '../src'
import { conflictCommands, isBinarySharedConflict } from '../src/state/pull-request.state'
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
afterEach(() => mounted.splice(0).forEach((w) => w.unmount()))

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

  it('stays out unless allowed and disables while busy', async () => {
    const w = make({ pull: mergedPull })
    expect(w.find('[data-delete-branch]').exists()).toBe(false)
    await w.setProps({ canDeleteBranch: true, branchBusy: true })
    expect(w.find('[data-delete-branch]').attributes('disabled')).toBeDefined()
  })

  it('shows the branch error', () => {
    const w = make({ pull: mergedPull, canDeleteBranch: true, branchError: 'Protected' })
    expect(w.find('[role=alert]').text()).toBe('Protected')
  })
})

describe('PynMergeBox conflicts', () => {
  it('collapses the command line help with the pyn commands', () => {
    const w = make({ pull: binaryConflictPull })
    const help = w.find('[data-conflict-help]')
    expect(help.attributes('open')).toBeUndefined()
    expect(help.text()).toContain('Resolve on the command line')
    const text = help.find('pre').text()
    expect(text).toContain(`pyn switch ${binaryConflictPull.head}`)
    expect(text).toContain(`pyn merge origin/${binaryConflictPull.base}`)
    expect(text).toContain('pyn add art/castle_wall.png')
    expect(text).toContain('pyn lock Content/Maps/Arena.umap')
    expect(text).not.toContain('pyn lock art/castle_wall.png')
  })

  it('notes a binary file in a shared path only, with a link to the policy', () => {
    const w = make({ pull: binaryConflictPull, policyHref: '/policy' })
    const notes = w.findAll('[data-binary-note]')
    expect(notes).toHaveLength(1)
    expect(notes[0]!.text()).toContain("can't be merged")
    expect(notes[0]!.find('a').attributes('href')).toBe('/policy')
    expect(w.findAll('[data-conflict]')[0]!.text()).toContain('Shared')
  })

  it('has no note or link without the data', () => {
    const w = make({ pull: conflictedPull })
    expect(w.find('[data-binary-note]').exists()).toBe(false)
    expect(w.find('[data-conflict-help]').exists()).toBe(true)
  })

  it('quotes paths for the shell', () => {
    const cmds = conflictCommands({
      base: 'main',
      head: 'a b',
      conflicts: [{ path: "it's.png", kind: 'binary' }],
    })
    expect(cmds[0]).toBe("pyn switch 'a b'")
    expect(cmds).toContain("pyn add 'it'\\''s.png'")
    expect(
      isBinarySharedConflict({ path: 'x', kind: 'binary', binary: true, mode: 'shared' }),
    ).toBe(true)
    expect(isBinarySharedConflict({ path: 'x', kind: 'binary', binary: true })).toBe(false)
  })
})

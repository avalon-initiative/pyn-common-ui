import { readdirSync, readFileSync } from 'node:fs'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { PynFileTree, PynFileView, PynFilesPanel, PynTree, fileCrumbs } from '../src'
import type { TreeEntry } from '../src'

const file = (path: string): TreeEntry => ({
  kind: 'file',
  name: path.split('/').pop()!,
  path,
  mode: 'shared',
})
const entries: TreeEntry[] = [
  { ...file('.pyn'), kind: 'folder' },
  file('.pyn/ignore'),
  file('.pyn/Ignore'),
]
const repo = { owner: 'o', name: 'qa-ignore' }
const both = ['ignore', 'Ignore']

describe('file and folder names keep their stored case', () => {
  it('in the file tree', () => {
    const w = mount(PynFileTree, { props: { ...repo, entries, expanded: ['.pyn'] } })
    expect(w.findAll('[role=treeitem]').map((i) => i.find('[class*=label]').text())).toEqual([
      '.pyn',
      ...both,
    ])
  })

  it('in the folder listing', () => {
    const w = mount(PynTree, { props: { ...repo, entries: entries.slice(1) } })
    const names = w.findAll('a[href*="/blob/"]').map((a) => a.text())
    expect(names).toEqual(both)
  })

  it('in the Go to file results', async () => {
    const w = mount(PynFilesPanel, { props: { ...repo, entries, collapsed: false } })
    await w.find('input').setValue('ignore')
    expect(w.findAll('[aria-label="Matching files"] a').map((a) => a.text())).toEqual([
      '.pyn/ignore',
      '.pyn/Ignore',
    ])
  })

  it('in the open file’s breadcrumbs and tree', () => {
    for (const name of both) {
      const path = `.pyn/${name}`
      expect(fileCrumbs(repo, path).map((c) => c.label)).toEqual(['qa-ignore', '.pyn', name])
      const w = mount(PynFileView, {
        props: { ...repo, path, entry: file(path), tree: entries, expanded: ['.pyn'] },
      })
      expect(w.find('nav[aria-label=Path] [aria-current=page]').text()).toBe(name)
      expect(w.find('[role=treeitem][aria-current=page]').text()).toBe(name)
    }
  })

  // jsdom applies no stylesheet, so case transforms are held to the modules that style no name.
  it('applies case transforms only where no name is shown', () => {
    const styled = readdirSync('src/styles')
      .filter((f) => /text-transform|::first-letter/.test(readFileSync(`src/styles/${f}`, 'utf8')))
      .sort()
    expect(styled).toEqual([
      'PynDeviceApproval.module.scss',
      'PynOrgHeader.module.scss',
      'PynOrgList.module.scss',
      'PynProfileLayout.module.scss',
      'PynRepoDetails.module.scss',
      'PynRepoRow.module.scss',
      'PynViewGroup.module.scss',
    ])
  })
})

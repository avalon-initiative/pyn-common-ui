import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { PynQuickSetup, PynRepoLanding, PynTree } from '../src'
import { repo, rootListing } from '../src/stories/landing-data'

const landing = (props: object) =>
  mount(PynRepoLanding, { props: { repo, path: '', listing: rootListing, ...props } })

describe('a repository holding only its policy file', () => {
  it('shows the quick setup above the file list', () => {
    const w = landing({ policyOnly: true })
    const setup = w.findComponent(PynQuickSetup)
    const tree = w.findComponent(PynTree)
    expect(setup.text()).toContain('Only the policy file so far: add your files and push.')
    expect(setup.text()).not.toContain('This repository is empty')
    expect(tree.exists()).toBe(true)
    expect(
      setup.element.compareDocumentPosition(tree.element) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
  })

  it('leaves other repositories and the truly empty one as before', () => {
    expect(landing({}).findComponent(PynQuickSetup).exists()).toBe(false)
    const empty = landing({ listing: { path: '', entries: [] } })
    expect(empty.findComponent(PynQuickSetup).text()).toContain('This repository is empty')
    expect(empty.findComponent(PynTree).exists()).toBe(false)
  })

  it('shows neither for a missing folder', () => {
    const w = landing({ missing: true, policyOnly: true })
    expect(w.findComponent(PynQuickSetup).exists()).toBe(false)
    expect(w.findComponent(PynTree).exists()).toBe(false)
  })
})

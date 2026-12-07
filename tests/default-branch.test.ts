import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { PynRepoDefaultBranch, PynRepoForm } from '../src'

const branches = [{ name: 'main' }, { name: 'develop' }]
const field = '[data-default-branch]'
const sent = (w: ReturnType<typeof mount>) =>
  (w.emitted('submit') as [Record<string, unknown>][]).at(-1)![0]

describe('PynRepoForm default branch field', () => {
  it.each([false, true])('is opt-in and sends only a filled value (steps: %s)', async (steps) => {
    const w = mount(PynRepoForm, { props: { owner: 'alice', steps } })
    expect(w.find(field).exists()).toBe(false)
    await w.setProps({ defaultBranchField: true })
    await w.find('form').trigger('submit')
    expect(sent(w)).not.toHaveProperty('default_branch')
    await w.find(field).setValue('  trunk ')
    await w.find('form').trigger('submit')
    expect(sent(w).default_branch).toBe('trunk')
  })

  it('is not part of editing', () => {
    const repo = { name: 'game', visibility: 'private' as const, lease_hours: 8 }
    const w = mount(PynRepoForm, { props: { owner: 'alice', repo, defaultBranchField: true } })
    expect(w.find(field).exists()).toBe(false)
  })
})

describe('PynRepoDefaultBranch', () => {
  const make = (props = {}) =>
    mount(PynRepoDefaultBranch, {
      props: { current: 'main', branches, ...props },
      global: { stubs: { teleport: true } },
    })
  const update = 'button[type="submit"]'
  const confirm = async (w: ReturnType<typeof make>) =>
    w
      .findAll('button')
      .find((b) => b.text() === 'Change default branch')!
      .trigger('click')

  it('emits change only after confirming another branch', async () => {
    const w = make()
    expect(w.find(update).attributes('disabled')).toBeDefined()
    await w.find('select').setValue('develop')
    await w.find('form').trigger('submit')
    expect(w.emitted('change')).toBeUndefined()
    await confirm(w)
    expect(w.emitted('change')).toEqual([['develop']])
  })

  it('keeps the choice with the refusal and ties it to the control', async () => {
    const w = make()
    await w.find('select').setValue('develop')
    await w.setProps({ error: 'The policy differs.' })
    const select = w.find('select')
    expect((select.element as HTMLSelectElement).value).toBe('develop')
    expect(select.attributes('aria-invalid')).toBe('true')
    const alert = w.find('[role="alert"]')
    expect(alert.text()).toBe('The policy differs.')
    expect(select.attributes('aria-describedby')).toContain(alert.attributes('id'))
  })

  it('follows the current branch and lists it even when the page of branches lacks it', async () => {
    const w = make({ current: 'trunk' })
    expect(w.findAll('option').map((o) => o.text())).toEqual(['trunk', 'main', 'develop'])
    await w.setProps({ current: 'develop' })
    expect((w.find('select').element as HTMLSelectElement).value).toBe('develop')
  })

  it('takes a typed name in an empty repository', async () => {
    const w = make({ branches: [], empty: true })
    await w.find('input').setValue(' trunk ')
    await w.find('form').trigger('submit')
    await confirm(w)
    expect(w.emitted('change')).toEqual([['trunk']])
  })

  it.each(['busy', 'readonly'])('disables the change while %s', (flag) => {
    const w = make({ [flag]: true })
    expect(w.find('select').attributes('disabled')).toBeDefined()
    expect(w.find(update).attributes('disabled')).toBeDefined()
  })
})

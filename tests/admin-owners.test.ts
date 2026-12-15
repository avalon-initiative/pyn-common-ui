import { DOMWrapper, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { PynAdminOwners, freezeReasonProblem, limitKeys, limitSource, parseCount } from '../src'
import { frozenOwner, orgOwner, ownerDefaults, userOwner } from '../src/stories/owner-admin-data'

const mounted: ReturnType<typeof mount>[] = []
const view = (props = {}) => {
  const w = mount(PynAdminOwners, {
    attachTo: document.body,
    props: { defaults: ownerDefaults, ...props },
  })
  mounted.push(w)
  return w
}
afterEach(() => {
  mounted.splice(0).forEach((w) => w.unmount())
  document.body.innerHTML = ''
})

describe('owner admin state', () => {
  it('lists members only for an organization', () => {
    expect(limitKeys('org')).toEqual(['repositories', 'members', 'storage_bytes'])
    expect(limitKeys('user')).toEqual(['repositories', 'storage_bytes'])
  })
  it('names the source of a limit', () => {
    expect(limitSource(orgOwner.limits.own, 'repositories')).toBe('own')
    expect(limitSource(orgOwner.limits.own, 'storage_bytes')).toBe('default')
  })
  it('checks the reason in bytes', () => {
    expect(freezeReasonProblem('  ')).toBe('empty')
    expect(freezeReasonProblem('ok')).toBeNull()
    expect(freezeReasonProblem('é'.repeat(257))).toBe('long')
  })
  it('parses whole counts only', () => {
    expect(parseCount('12')).toBe(12)
    expect(parseCount('1.5')).toBeNull()
    expect(parseCount('-1')).toBeNull()
    expect(parseCount('')).toBeNull()
  })
})

describe('PynAdminOwners', () => {
  it('emits the searched name', async () => {
    const w = view({ query: ' acme ' })
    await w.find('form[role="search"]').trigger('submit')
    expect(w.emitted('search')![0]).toEqual(['acme'])
  })
  it('shows each limit with its source', () => {
    const w = view({ owner: orgOwner })
    const rows = w.findAll('[data-limit]')
    expect(rows.map((r) => r.attributes('data-limit'))).toEqual([
      'repositories',
      'members',
      'storage_bytes',
    ])
    expect(rows[0]!.find('[data-source]').text()).toBe('Own')
    expect(rows[2]!.find('[data-source]').text()).toBe('Server default')
    expect(rows[2]!.find('[data-value]').text()).toBe('10 GB')
  })
  it('has no member limit for a user', () => {
    expect(view({ owner: userOwner }).find('[data-limit="members"]').exists()).toBe(false)
  })
  it('sets a count limit', async () => {
    const w = view({ owner: orgOwner })
    await w.find('[data-limit="repositories"] [data-edit]').trigger('click')
    await w.find('[data-limit-input]').setValue('300')
    await w.find('[data-limit="repositories"] form').trigger('submit')
    expect(w.emitted('setLimits')![0]).toEqual(['acme', { repositories: 300 }])
  })
  it('sets storage in bytes from the unit', async () => {
    const w = view({ owner: orgOwner })
    await w.find('[data-limit="storage_bytes"] [data-edit]').trigger('click')
    await w.find('[data-limit-input]').setValue('2')
    await w.find('[data-limit="storage_bytes"] form').trigger('submit')
    expect(w.emitted('setLimits')![0]).toEqual(['acme', { storage_bytes: 2 * 1024 ** 3 }])
  })
  it('refuses an invalid value', async () => {
    const w = view({ owner: orgOwner })
    await w.find('[data-limit="repositories"] [data-edit]').trigger('click')
    await w.find('[data-limit-input]').setValue('')
    await w.find('[data-limit="repositories"] form').trigger('submit')
    expect(w.emitted('setLimits')).toBeUndefined()
    expect(w.find('[data-limit-input]').attributes('aria-invalid')).toBe('true')
  })
  it('clears an own limit to the server default', async () => {
    const w = view({ owner: orgOwner })
    expect(w.find('[data-limit="storage_bytes"] [data-clear]').exists()).toBe(false)
    await w.find('[data-limit="members"] [data-clear]').trigger('click')
    expect(w.emitted('setLimits')![0]).toEqual(['acme', { members: null }])
  })
  it('freezes only with a reason', async () => {
    const w = view({ owner: orgOwner })
    await w.find('[data-freeze-open]').trigger('click')
    const confirm = [...document.body.querySelectorAll('button')].find(
      (b) => b.textContent?.trim() === 'Freeze owner',
    )!
    expect(confirm.disabled).toBe(true)
    await new DOMWrapper(document.body.querySelector('textarea')!).setValue('  Abuse report  ')
    expect(confirm.disabled).toBe(false)
    confirm.click()
    expect(w.emitted('freeze')![0]).toEqual(['acme', 'Abuse report'])
  })
  it('shows the freeze reason and unfreezes after confirming', async () => {
    const w = view({ owner: frozenOwner })
    expect(w.find('[data-frozen-label]').exists()).toBe(true)
    expect(w.find('[data-reason]').text()).toContain('Unpaid invoice')
    await w.find('[data-unfreeze]').trigger('click')
    expect(w.emitted('unfreeze')).toBeUndefined()
    const confirm = [...document.body.querySelectorAll('button')].find(
      (b) => b.textContent?.trim() === 'Unfreeze owner',
    )!
    confirm.click()
    expect(w.emitted('unfreeze')![0]).toEqual(['acme'])
  })
  it('says when nothing matched', () => {
    expect(view({ notFound: 'nobody' }).find('[data-not-found]').text()).toContain('nobody')
  })
})

import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { PynNotices, PynSecondFactor } from '../src'
import { noticeTitle } from '../src/state/two-factor.state'
import { notices } from '../src/stories/two-factor-data'

describe('PynSecondFactor compact', () => {
  it('keeps the page mark, heading and Back to sign in by default', () => {
    const w = mount(PynSecondFactor)
    expect(w.find('h2').text()).toBe('Two-step verification')
    expect(w.text()).toContain('PYN')
    expect(w.find('[data-cancel]').text()).toBe('Back to sign in')
    expect(w.attributes('data-compact')).toBeUndefined()
  })

  it('drops the mark and heading and names the form instead', () => {
    const w = mount(PynSecondFactor, { props: { compact: true } })
    expect(w.find('h2').exists()).toBe(false)
    expect(w.text()).not.toContain('PYN')
    expect(w.find('form').attributes('aria-label')).toBe('Two-step verification')
    expect(w.attributes('data-compact')).toBe('true')
  })

  it('reads Cancel when compact, or the given label, and emits cancel', async () => {
    const w = mount(PynSecondFactor, { props: { compact: true } })
    expect(w.find('[data-cancel]').text()).toBe('Cancel')
    await w.find('[data-cancel]').trigger('click')
    expect(w.emitted('cancel')).toHaveLength(1)
    await w.setProps({ cancelLabel: 'Not now' })
    expect(w.find('[data-cancel]').text()).toBe('Not now')
    const page = mount(PynSecondFactor, { props: { cancelLabel: 'Leave' } })
    expect(page.find('[data-cancel]').text()).toBe('Leave')
  })

  it('still submits a code', async () => {
    const w = mount(PynSecondFactor, { props: { compact: true } })
    await w.find('input').setValue(' 123456 ')
    await w.find('form').trigger('submit')
    expect(w.emitted('submit')![0]).toEqual([{ kind: 'totp', code: '123456' }])
  })
})

describe('PynNotices identity_linked', () => {
  it('has a title for the linked identity notice', () => {
    expect(noticeTitle('identity_linked')).toBe('A sign-in provider was linked to your account')
    const w = mount(PynNotices, { props: { notices } })
    expect(w.text()).toContain('A sign-in provider was linked to your account')
    expect(w.text()).toContain('https://id.example')
  })
})

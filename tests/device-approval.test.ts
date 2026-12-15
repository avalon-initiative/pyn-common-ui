// Device code helpers and the CLI device approval page.
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import PynDeviceApproval from '../src/components/PynDeviceApproval.vue'
import {
  deviceCodeStrays,
  formatExpiresIn,
  isDeviceCode,
  normalizeDeviceCode,
} from '../src/state/device-code.state'
import { deviceNow, deviceRequest } from '../src/stories/device-approval-data'

describe('device code helpers', () => {
  it('upper-cases, strips separators, caps at 8 and adds the dash', () => {
    expect(normalizeDeviceCode('bhkt')).toBe('BHKT')
    expect(normalizeDeviceCode('bhktw')).toBe('BHKT-W')
    expect(normalizeDeviceCode(' bh kt-wq zd ')).toBe('BHKT-WQZD')
    expect(normalizeDeviceCode('bhktwqzdxx')).toBe('BHKT-WQZD')
    expect(normalizeDeviceCode('BHKT-')).toBe('BHKT')
  })

  it('accepts only complete codes from the alphabet', () => {
    expect(isDeviceCode('BHKT-WQZD')).toBe(true)
    expect(isDeviceCode('BHKT-WQZ')).toBe(false)
    expect(isDeviceCode('BHKT-WQZA')).toBe(false)
    expect(isDeviceCode('BHKTWQZD')).toBe(false)
  })

  it('lists stray characters once each', () => {
    expect(deviceCodeStrays('BAKE-Y0A1')).toEqual(['A', 'E', 'Y', '0', '1'])
    expect(deviceCodeStrays('BHKT-WQZD')).toEqual([])
  })

  it('says how long a request has left', () => {
    const at = (iso: string) => formatExpiresIn(iso, deviceNow)
    expect(at('2026-12-01T12:09:00Z')).toBe('in 9 minutes')
    expect(at('2026-12-01T12:01:30Z')).toBe('in 1 minute')
    expect(at('2026-12-01T12:00:30Z')).toBe('in less than a minute')
    expect(at('2026-12-01T14:00:00Z')).toBe('in 2 hours')
    expect(at('2026-12-01T12:00:00Z')).toBeNull()
  })
})

describe('PynDeviceApproval code entry', () => {
  const page = (props = {}) => mount(PynDeviceApproval, { props: { now: deviceNow, ...props } })

  it('puts the decorative logo above a labelled one-time-code field', () => {
    const w = page()
    expect(w.get('[data-logo]').element.nextElementSibling?.tagName).toBe('H1')
    const input = w.get('input')
    expect(input.element.closest('label')?.textContent).toContain('Device code')
    expect(input.attributes('autocomplete')).toBe('one-time-code')
    expect(w.find('[data-user-code]').exists()).toBe(false)
  })

  it('normalises as typed and submits the code', async () => {
    const w = page()
    const input = w.get('input')
    await input.setValue('bhkt wqzd')
    expect((input.element as HTMLInputElement).value).toBe('BHKT-WQZD')
    await w.get('form').trigger('submit')
    expect(w.emitted('submit')).toEqual([['BHKT-WQZD']])
  })

  it('refuses an incomplete code without emitting', async () => {
    const w = page()
    await w.get('input').setValue('bhk')
    await w.get('form').trigger('submit')
    expect(w.emitted('submit')).toBeUndefined()
    expect(w.get('[data-code-message]').text()).toBe('Enter all 8 letters of the code.')
    expect(w.get('input').attributes('aria-invalid')).toBe('true')
  })

  it('names characters no code contains', async () => {
    const w = page()
    await w.get('input').setValue('bake')
    const message = w.get('[data-code-message]')
    expect(message.text()).toContain('remove A, E')
    expect(w.get('input').attributes('aria-describedby')).toBe(message.attributes('id'))
    await w.get('form').trigger('submit')
    expect(w.emitted('submit')).toBeUndefined()
  })

  it('shows the error as an alert tied to the field', () => {
    const w = page({ error: 'No sign-in request has that code.' })
    const alert = w.get('[role="alert"]')
    expect(alert.text()).toBe('No sign-in request has that code.')
    expect(w.get('input').attributes('aria-describedby')).toContain(alert.attributes('id'))
  })

  it('disables the field and button while busy', () => {
    const w = page({ busy: true })
    expect(w.get('input').attributes('disabled')).toBeDefined()
    const button = w.get('button[type="submit"]')
    expect(button.attributes('disabled')).toBeDefined()
    expect(button.text()).toBe('Checking…')
  })
})

describe('PynDeviceApproval request', () => {
  const page = (props = {}) =>
    mount(PynDeviceApproval, {
      props: { now: deviceNow, request: deviceRequest, ...props },
    })

  it('shows the code, client, unverified hostname, IP and expiry', () => {
    const w = page()
    expect(w.get('[data-user-code]').text()).toBe('BHKT-WQZD')
    expect(w.get('[data-client]').text()).toBe('pyn CLI 0.3.1')
    expect(w.get('[data-hostname]').text()).toContain('lv-workstation')
    expect(w.get('[data-unverified]').text()).toBe('Reported by the device, not verified')
    expect(w.get('[data-ip]').text()).toBe('203.0.113.24')
    expect(w.get('[data-expires] time').text()).toBe('in 9 minutes')
    expect(w.get('[data-access-notice]').text()).toContain('full access to your account')
  })

  it('says when no hostname was reported', () => {
    const w = page({ request: { ...deviceRequest, hostname: null } })
    expect(w.get('[data-hostname]').text()).toContain('Not reported')
  })

  it('warns only when the request IP differs from the viewer', () => {
    const viewer = (viewer_ip: string | null) => page({ request: { ...deviceRequest, viewer_ip } })
    expect(page().find('[data-ip-warning]').exists()).toBe(false)
    expect(viewer(null).find('[data-ip-warning]').exists()).toBe(false)
    expect(viewer(' 203.0.113.24 ').find('[data-ip-warning]').exists()).toBe(false)
    const warning = viewer('198.51.100.7').get('[data-ip-warning]')
    expect(warning.text()).toContain('Warning:')
    expect(warning.text()).toContain('198.51.100.7')
  })

  it('emits approve and deny, labelling the pressed button while busy', async () => {
    const w = page()
    await w.get('[data-approve]').trigger('click')
    await w.get('[data-deny]').trigger('click')
    expect(w.emitted('approve')).toHaveLength(1)
    expect(w.emitted('deny')).toHaveLength(1)
    await w.get('[data-approve]').trigger('click')
    await w.setProps({ busy: true })
    expect(w.get('[data-approve]').text()).toBe('Approving…')
    expect(w.get('[data-approve]').attributes('disabled')).toBeDefined()
    expect(w.get('[data-deny]').text()).toBe('Deny')
    expect(w.get('[data-deny]').attributes('disabled')).toBeDefined()
  })

  it('blocks approval once the request has expired', () => {
    const w = page({ now: new Date('2026-12-01T12:10:00Z') })
    expect(w.get('[data-expires]').text()).toBe('Expired')
    expect(w.get('[data-approve]').attributes('disabled')).toBeDefined()
    expect(w.get('[data-deny]').attributes('disabled')).toBeUndefined()
  })

  it('moves focus to the new heading when the view changes', async () => {
    const w = mount(PynDeviceApproval, { props: { now: deviceNow }, attachTo: document.body })
    await w.setProps({ request: deviceRequest })
    await nextTick()
    expect(document.activeElement?.textContent).toBe('Approve this sign-in?')
    w.unmount()
  })
})

describe('PynDeviceApproval result', () => {
  it.each([
    ['approved', 'Device connected', false],
    ['denied', 'Sign-in denied', true],
    ['expired', 'Request expired', true],
  ] as const)('shows %s with its own text', async (result, title, restart) => {
    const w = mount(PynDeviceApproval, { props: { result, request: deviceRequest } })
    expect(w.get('h1').text()).toBe(title)
    expect(w.get('[role="status"]').attributes('data-result')).toBe(result)
    expect(w.find('[data-approve]').exists()).toBe(false)
    expect(w.find('[data-restart]').exists()).toBe(restart)
    if (restart) {
      await w.get('[data-restart]').trigger('click')
      expect(w.emitted('restart')).toHaveLength(1)
    }
  })
})

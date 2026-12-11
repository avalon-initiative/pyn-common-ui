import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import PynPasswordForm from '../src/components/PynPasswordForm.vue'

describe('PynPasswordForm success message', () => {
  it('sits under the submit button', () => {
    const w = mount(PynPasswordForm, { props: { success: 'Password changed.' } })
    const button = w.get('button[type=submit]').element
    expect(button.nextElementSibling?.getAttribute('role')).toBe('status')
    expect(button.nextElementSibling?.textContent).toBe('Password changed.')
  })
})

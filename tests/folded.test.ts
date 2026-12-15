import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import PynFolded from '../src/components/PynFolded.vue'

const slots = { default: '<p>inside</p>' }

describe('PynFolded', () => {
  it('renders nothing at zero', () => {
    const w = mount(PynFolded, { props: { count: 0 }, slots })
    expect(w.find('[data-folded]').exists()).toBe(false)
  })

  it('is closed by default and counts in its summary', () => {
    const w = mount(PynFolded, { props: { count: 3 }, slots })
    const d = w.find('[data-folded]')
    expect(d.element.hasAttribute('open')).toBe(false)
    expect(d.find('summary').text()).toBe('Revoked and expired (3)')
    expect(d.text()).toContain('inside')
  })

  it('takes its own label', () => {
    const w = mount(PynFolded, { props: { count: 1, label: 'Older' }, slots })
    expect(w.find('summary').text()).toBe('Older (1)')
  })
})

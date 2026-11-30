import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { PynCommitEmail } from '../src'
import { accountEmails, chosenCommitEmail, privateCommitEmail } from '../src/stories/email-data'

const make = (props: Record<string, unknown> = {}) =>
  mount(PynCommitEmail, {
    props: { commitEmail: privateCommitEmail, emails: accountEmails, ...props },
  })
const sw = (w: ReturnType<typeof make>) => w.find('input[role=switch]')

describe('PynCommitEmail', () => {
  it('shows the private address while kept private, with a labelled switch', () => {
    const w = make()
    expect(sw(w).element).toHaveProperty('checked', true)
    expect(w.find('label').text()).toBe('Keep my email address private')
    const help = w.find(`#${sw(w).attributes('aria-describedby')}`)
    expect(help.exists()).toBe(true)
    expect(w.find('[data-private]').text()).toBe(
      `Commits use ${privateCommitEmail.private_address}`,
    )
    expect(w.find('select').exists()).toBe(false)
  })

  it('turning it off emits the primary verified address, then on emits keep_private', async () => {
    const w = make()
    await sw(w).setValue(false)
    expect(w.emitted('change')![0]).toEqual([{ keep_private: false, address: 'alice@example.com' }])
    await sw(w).setValue(true)
    expect(w.emitted('change')![1]).toEqual([{ keep_private: true }])
  })

  it('offers only verified addresses and emits the one picked', async () => {
    const w = make({ commitEmail: chosenCommitEmail })
    expect(sw(w).element).toHaveProperty('checked', false)
    const select = w.find('select')
    expect(select.findAll('option').map((o) => o.text())).toEqual([
      'alice@example.com',
      'alice@work.example',
    ])
    expect((select.element as HTMLSelectElement).value).toBe('alice@work.example')
    expect(w.find(`label[for="${select.attributes('id')}"]`).text()).toBe('Address on commits')
    await select.setValue('alice@example.com')
    expect(w.emitted('change')).toEqual([[{ keep_private: false, address: 'alice@example.com' }]])
  })

  it('keeps the switch on without a verified address', () => {
    const w = make({ emails: accountEmails.filter((e) => !e.verified) })
    expect(sw(w).attributes()).toHaveProperty('disabled')
    expect(w.text()).toContain('Verify an address')
  })

  it('disables the controls while busy and announces an error, snapping back', async () => {
    const busy = make({ commitEmail: chosenCommitEmail, busy: true })
    expect(sw(busy).attributes()).toHaveProperty('disabled')
    expect(busy.find('select').attributes()).toHaveProperty('disabled')
    expect(busy.find('[role=status]').text()).toBe('Saving…')
    expect(busy.find('section').attributes('aria-busy')).toBe('true')

    const w = make({ commitEmail: chosenCommitEmail })
    await sw(w).setValue(true)
    expect(w.find('select').exists()).toBe(false)
    await w.setProps({ error: 'Could not save.' })
    expect(w.find('[role=alert]').text()).toBe('Could not save.')
    expect(sw(w).element).toHaveProperty('checked', false)
    expect((w.find('select').element as HTMLSelectElement).value).toBe('alice@work.example')
  })
})

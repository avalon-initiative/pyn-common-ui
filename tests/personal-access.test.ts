import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { PynAccessPage, PynAddPerson, PynRepoCollaborators } from '../src'
import { accessRoles, personalRows } from '../src/stories/access-page-data'

const mounted: { unmount(): void }[] = []
afterEach(() => mounted.splice(0).forEach((w) => w.unmount()))

const base = { rows: personalRows, count: personalRows.length, roles: accessRoles, canManage: true }
const buttons = (w: ReturnType<typeof mount>) => w.findAll('button').map((b) => b.text())

describe('access page of a repository owned by a person', () => {
  const w = () => mount(PynAccessPage, { props: { ...base, directPeople: 2 } })

  it('has no organization controls', () => {
    const page = w()
    expect(page.findAll('[data-card]').map((c) => c.attributes('data-card'))).toEqual(['direct'])
    expect(page.find('[role=tablist]').exists()).toBe(false)
    expect(page.find('[role=tabpanel]').exists()).toBe(false)
    expect(page.find('select[aria-label="Type"]').exists()).toBe(false)
    expect(buttons(page)).toContain('Add people')
    expect(buttons(page)).not.toContain('Add teams')
    expect(buttons(page)).not.toContain('Create team')
    expect(page.text()).toContain('2 people have direct access')
    expect(page.text()).not.toContain('team')
  })

  it("shows the owner's row read-only and offers no Revoke on a person", () => {
    const [owner, other] = w().findAll('li')
    expect(owner!.find('[data-role]').text()).toBe('Owner, admin')
    expect(owner!.find('select').exists()).toBe(false)
    expect(other!.find('select').exists()).toBe(true)
    expect(w().find('button[aria-label^="Revoke"]').exists()).toBe(false)
  })
})

describe('adding a person', () => {
  const make = (props: object = {}) => {
    const w = mount(PynAddPerson, {
      props: { roles: accessRoles, ...props },
      attachTo: document.body,
    })
    mounted.push(w)
    return w
  }
  const submitName = async (w: ReturnType<typeof make>, name: string) => {
    await w.find('input').setValue(name)
    await w.find('form').trigger('submit')
  }

  it('asks for a name and a role only, and keeps them after submitting', async () => {
    const w = make()
    expect(w.find('input[type=password]').exists()).toBe(false)
    await submitName(w, ' dana ')
    expect(w.emitted('addUser')).toEqual([[{ username: 'dana', password: '', role: 'reader' }]])
    expect(w.find('input').element.value).toBe(' dana ')
  })

  it('asks for a first password when the account can be created', async () => {
    const w = make()
    await submitName(w, 'dana')
    await w.setProps({ unknownName: 'dana', canCreate: true })
    await flushPromises()
    const password = w.find('input[type=password]')
    expect(document.activeElement).toBe(password.element)
    expect(w.text()).toContain('No account named dana yet')
    await password.setValue('long enough pw')
    await w.find('form').trigger('submit')
    expect(w.emitted('addUser')!.at(-1)).toEqual([
      { username: 'dana', password: 'long enough pw', role: 'reader' },
    ])
    await w.find('input').setValue('dan')
    expect(w.find('input[type=password]').exists()).toBe(false)
  })

  it('points at invitations when the viewer cannot create accounts', async () => {
    const w = make({ canInvite: true })
    await submitName(w, 'dana')
    await w.setProps({ unknownName: 'dana' })
    expect(w.text()).toContain('No account named dana: send an invitation instead.')
    expect(w.find('input[type=password]').exists()).toBe(false)
    expect(w.find('button[type=submit]').attributes('disabled')).toBeDefined()
    await w
      .findAll('button')
      .find((b) => b.text() === 'New invitation')!
      .trigger('click')
    expect(w.emitted('invite')).toHaveLength(1)
  })

  it('opens the invitation form from the access page', async () => {
    const w = mount(PynRepoCollaborators, {
      props: { ...base, invites: [], adding: 'people', addPersonUnknown: 'dana' },
    })
    await w.find('[data-add=people] input').setValue('dana')
    await w
      .find('[data-add=people]')
      .findAll('button')
      .find((b) => b.text() === 'New invitation')!
      .trigger('click')
    expect(w.emitted('update:adding')?.at(-1)).toEqual([undefined])
    expect(w.emitted('update:inviting')?.at(-1)).toEqual([true])
  })
})

import type { Meta, StoryObj } from '@storybook/vue3'
import PynAddPerson from '../components/PynAddPerson.vue'

const meta: Meta<typeof PynAddPerson> = {
  title: 'Repository/PynAddPerson',
  component: PynAddPerson,
  args: { roles: ['reader', 'writer', 'maintainer', 'admin'] },
}
export default meta
type Story = StoryObj<typeof PynAddPerson>

export const Default: Story = {}
export const UserExists: Story = {
  args: { error: 'that user name is already taken' },
}
export const Cancelable: Story = { args: { cancelLabel: 'Cancel' } }
export const ReadOnly: Story = { args: { readonly: true } }
export const NoSuchAccount: Story = {
  args: { unknownName: 'dana', canCreate: true },
  play: ({ canvasElement }) => {
    const input = canvasElement.querySelector('input')!
    input.value = 'dana'
    input.dispatchEvent(new Event('input'))
  },
}
export const SendAnInvitation: Story = {
  args: { unknownName: 'dana', canInvite: true },
  play: ({ canvasElement }) => {
    const input = canvasElement.querySelector('input')!
    input.value = 'dana'
    input.dispatchEvent(new Event('input'))
  },
}

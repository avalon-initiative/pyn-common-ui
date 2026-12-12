import { provide } from 'vue'
import type { Meta, StoryObj } from '@storybook/vue3'
import PynPerson from '../components/PynPerson.vue'
import { personHrefKey } from '../state/person.state'
import { aliciaIdentity, bobIdentity, carolIdentity } from './person-data'

const meta: Meta<typeof PynPerson> = {
  title: 'Profile/PynPerson',
  component: PynPerson,
  args: { name: 'bob' },
}
export default meta
type Story = StoryObj<typeof PynPerson>

export const NameOnly: Story = {}
export const WithIdentity: Story = { args: { identity: bobIdentity } }
export const WithAvatar: Story = { args: { name: 'alicia', identity: aliciaIdentity } }
export const NoDisplayName: Story = { args: { name: 'carol', identity: carolIdentity } }
export const Renamed: Story = { args: { name: 'alice', current: 'alicia' } }
export const RenamedWithIdentity: Story = {
  args: { name: 'alice', current: 'alicia', identity: aliciaIdentity },
}
export const WithoutAvatar: Story = { args: { identity: bobIdentity, avatar: false } }

const linked = [
  () => ({
    setup: () => provide(personHrefKey, (user: string) => `/${user}`),
    template: '<story />',
  }),
]
export const Linked: Story = { args: { account: true }, decorators: linked }
export const LinkedWithIdentity: Story = {
  args: { name: 'alicia', identity: aliciaIdentity },
  decorators: linked,
}
export const LinkedRenamed: Story = {
  args: { name: 'alice', current: 'alicia', account: true },
  decorators: linked,
}
export const AccountGone: Story = {
  args: { name: 'alice', current: null, account: true },
  decorators: linked,
}
export const ExplicitHref: Story = { args: { href: '/people/bob' } }
export const InsideALink: Story = {
  args: { identity: bobIdentity },
  decorators: [
    ...linked,
    () => ({ template: '<a href="/row" style="display: inline-block"><story /></a>' }),
  ],
}
export const NotAnAccount: Story = {
  args: { name: 'Bob/studio', account: true },
  decorators: linked,
}
export const WrittenNameWithoutIdentity: Story = { args: { name: 'bob' }, decorators: linked }

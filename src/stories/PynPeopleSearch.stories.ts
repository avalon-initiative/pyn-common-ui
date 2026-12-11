import type { Meta, StoryObj } from '@storybook/vue3'
import PynPeopleList from '../components/PynPeopleList.vue'
import PynPeopleSearch from '../components/PynPeopleSearch.vue'

const meta: Meta<typeof PynPeopleSearch> = {
  title: 'Profile/PynPeopleSearch',
  component: PynPeopleSearch,
}
export default meta
type Story = StoryObj<typeof PynPeopleSearch>

export const Default: Story = {}
export const Busy: Story = { args: { busy: true } }
export const AboveTheList: Story = {
  render: () => ({
    components: { PynPeopleList, PynPeopleSearch },
    setup: () => ({
      people: [{ identity: { user: 'qa-erin' } }, { identity: { user: 'qa-frank' } }],
    }),
    template: '<PynPeopleSearch /><PynPeopleList :people="people" />',
  }),
}

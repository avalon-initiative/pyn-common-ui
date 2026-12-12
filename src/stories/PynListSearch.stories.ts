import type { Meta, StoryObj } from '@storybook/vue3'
import PynListSearch from '../components/PynListSearch.vue'

const meta: Meta<typeof PynListSearch> = {
  title: 'Pyn/PynListSearch',
  component: PynListSearch,
  args: { label: 'Search repositories' },
}
export default meta
type Story = StoryObj<typeof PynListSearch>

export const Empty: Story = {}
export const WithQuery: Story = { args: { modelValue: 'castle' } }
export const CustomPlaceholder: Story = { args: { placeholder: 'Find a repository' } }

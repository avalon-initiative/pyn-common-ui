import type { Meta, StoryObj } from '@storybook/vue3'
import PynRepoRow from '../components/PynRepoRow.vue'
import { repos } from './profile-data'

const meta: Meta<typeof PynRepoRow> = {
  title: 'Pyn/PynRepoRow',
  component: PynRepoRow,
  args: { repo: repos[0], now: new Date('2026-11-16T09:00:00Z') },
  render: (args) => ({
    components: { PynRepoRow },
    setup: () => ({ args }),
    template: '<ul><PynRepoRow v-bind="args" /></ul>',
  }),
}
export default meta
type Story = StoryObj<typeof PynRepoRow>

export const Detailed: Story = {}
export const Compact: Story = { args: { repo: repos[1], hideOwner: true } }
export const Private: Story = { args: { repo: repos[2] } }

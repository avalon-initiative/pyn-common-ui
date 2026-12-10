import type { Meta, StoryObj } from '@storybook/vue3'
import PynContributors from '../components/PynContributors.vue'
import { insightCommits } from './insights-data'
import { now } from './landing-data'

const meta: Meta<typeof PynContributors> = {
  title: 'Browse/PynContributors',
  component: PynContributors,
  args: { commits: insightCommits, now },
}
export default meta
type Story = StoryObj<typeof PynContributors>

export const Default: Story = {}
export const Capped: Story = { args: { max: 2 } }
export const Empty: Story = { args: { commits: [] } }

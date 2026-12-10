import type { Meta, StoryObj } from '@storybook/vue3'
import PynCommitActivity from '../components/PynCommitActivity.vue'
import { insightCommits } from './insights-data'
import { now } from './landing-data'

const meta: Meta<typeof PynCommitActivity> = {
  title: 'Browse/PynCommitActivity',
  component: PynCommitActivity,
  args: { commits: insightCommits, branch: 'main', now },
}
export default meta
type Story = StoryObj<typeof PynCommitActivity>

export const Default: Story = {}
export const Empty: Story = { args: { commits: [] } }
export const Truncated: Story = { args: { truncated: true } }
export const HalfYear: Story = { args: { weeks: 26 } }

import type { Meta, StoryObj } from '@storybook/vue3'
import PynPullCommits from '../components/PynPullCommits.vue'
import { now } from './landing-data'
import { pullCommits } from './pull-request-data'
import { badSignature, verifiedSignature } from './signature-data'

const meta: Meta<typeof PynPullCommits> = {
  title: 'Pull requests/PynPullCommits',
  component: PynPullCommits,
  args: { commits: pullCommits, now },
}
export default meta
type Story = StoryObj<typeof PynPullCommits>

export const Default: Story = {}
export const Empty: Story = { args: { commits: [] } }
export const WithSignatures: Story = {
  args: {
    commits: pullCommits.map((c, i) => ({
      ...c,
      verification: [verifiedSignature, badSignature, undefined][i],
    })),
  },
}
export const WithDescription: Story = {
  args: {
    commits: pullCommits.map((c, i) =>
      i === 0 ? { ...c, message: `${c.message}\n\nThe second floor now has a secret door.\n` } : c,
    ),
  },
}

import type { Meta, StoryObj } from '@storybook/vue3'
import PynDiffThread from '../components/PynDiffThread.vue'
import { now } from './landing-data'
import { pullThreads } from './pull-request-data'

const meta: Meta<typeof PynDiffThread> = {
  title: 'Diff/PynDiffThread',
  component: PynDiffThread,
  parameters: { layout: 'padded' },
  args: {
    thread: pullThreads[0]!,
    owner: 'acme',
    name: 'castle-quest',
    now,
    canReply: true,
    canResolve: true,
  },
}
export default meta
type Story = StoryObj<typeof PynDiffThread>

export const Open: Story = {}
export const Resolved: Story = { args: { thread: pullThreads[1]! } }
export const Outdated: Story = { args: { thread: pullThreads[2]!, showLine: true } }
export const Replying: Story = { args: { replying: true } }
export const ReadOnly: Story = { args: { canReply: false, canResolve: false } }
export const NewestFirst: Story = { args: { order: 'newest_first' } }
export const ResolveFailed: Story = { args: { error: 'Could not resolve the conversation.' } }
export const UnsentReply: Story = { args: { replying: true, draft: 'I will check the allocator' } }

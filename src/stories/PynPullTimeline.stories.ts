import type { Meta, StoryObj } from '@storybook/vue3'
import PynPullTimeline from '../components/PynPullTimeline.vue'
import { now } from './landing-data'
import { openPull, pullEvents, reviewEvents } from './pull-request-data'

const description = {
  id: 'description',
  kind: 'comment' as const,
  actor: openPull.author,
  at: openPull.opened_at,
  body: openPull.body,
}

const meta: Meta<typeof PynPullTimeline> = {
  title: 'Pull requests/PynPullTimeline',
  component: PynPullTimeline,
  parameters: { layout: 'padded' },
  args: {
    events: [description, ...pullEvents, ...reviewEvents],
    owner: 'acme',
    name: 'castle-quest',
    now,
    pinFirst: true,
  },
}
export default meta
type Story = StoryObj<typeof PynPullTimeline>

export const OldestFirst: Story = { args: { order: 'oldest_first' } }
/** The description stays on top; everything after it runs newest first. */
export const NewestFirst: Story = { args: { order: 'newest_first' } }

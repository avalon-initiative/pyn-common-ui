import type { Meta, StoryObj } from '@storybook/vue3'
import PynPullTimeline from '../components/PynPullTimeline.vue'
import { now } from './landing-data'
import { aliceIdentity } from './person-data'
import { lockfile } from './diff-data'
import { openPull, pullEvents, pullThreads, reviewEvents } from './pull-request-data'
import { threadContext } from '../state/review.state'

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
/** A person with a picture reads on the same baseline as the words after the name. */
export const WithPictures: Story = {
  args: {
    events: [description, ...pullEvents, ...reviewEvents].map((e) => ({
      ...e,
      actor: { ...e.actor, avatar_url: aliceIdentity.avatar_url },
    })),
  },
}
/** The description stays on top; everything after it runs newest first. */
export const NewestFirst: Story = { args: { order: 'newest_first' } }
/** Only the first page is loaded: "Load more" follows the newest loaded event. */
export const MoreAtEnd: Story = { args: { events: [description, ...pullEvents], hasMore: true } }
/** The first and the newest events are loaded; the middle is hidden behind "Load 37 more". */
export const HiddenMiddle: Story = { args: { hasMore: true, moreAt: 2, hiddenCount: 37 } }
export const HiddenMiddleNewestFirst: Story = {
  args: { ...HiddenMiddle.args, order: 'newest_first' },
}
export const LoadingMore: Story = { args: { ...HiddenMiddle.args, busy: true } }
/** Each review lists its line comments, also one without a summary; one is outdated. */
export const ReviewLineComments: Story = {
  args: {
    events: [description, ...reviewEvents],
    threads: pullThreads,
    basePath: openPull.href,
    context: Object.fromEntries(pullThreads.map((t) => [t.id, threadContext([lockfile], t)])),
  },
}

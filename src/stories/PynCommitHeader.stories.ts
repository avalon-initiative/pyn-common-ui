import type { Meta, StoryObj } from '@storybook/vue3'
import PynCommitHeader from '../components/PynCommitHeader.vue'
import {
  commitNow,
  committerCommit,
  longBodyCommit,
  mergeCommit,
  plainCommit,
  rootCommit,
  signedCommit,
} from './commit-data'

const meta: Meta<typeof PynCommitHeader> = {
  title: 'Repository/PynCommitHeader',
  component: PynCommitHeader,
  args: {
    commit: plainCommit,
    now: commitNow,
    parentHref: (c: string) => `#/commit/${c}`,
    browseHref: '#/tree',
  },
}
export default meta
type Story = StoryObj<typeof PynCommitHeader>

export const Plain: Story = {}
export const Merge: Story = { args: { commit: mergeCommit } }
export const Root: Story = { args: { commit: rootCommit } }
export const Signed: Story = { args: { commit: signedCommit } }
export const LongBody: Story = { args: { commit: longBodyCommit } }
export const CommitterDiffers: Story = { args: { commit: committerCommit } }
export const PlainLinks: Story = { args: { parentHref: undefined, browseHref: undefined } }

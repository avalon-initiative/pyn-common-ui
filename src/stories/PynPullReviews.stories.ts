import type { Meta, StoryObj } from '@storybook/vue3'
import PynPullReviews from '../components/PynPullReviews.vue'
import { now } from './landing-data'
import { approvedStatus, changesRequestedStatus, reviewStatus } from './pull-request-data'

const meta: Meta<typeof PynPullReviews> = {
  title: 'Pull requests/PynPullReviews',
  component: PynPullReviews,
  args: { status: reviewStatus, now },
}
export default meta
type Story = StoryObj<typeof PynPullReviews>

export const ReviewRequired: Story = {}
export const ChangesRequested: Story = { args: { status: changesRequestedStatus } }
export const Approved: Story = { args: { status: approvedStatus } }
export const CanDismiss: Story = { args: { status: changesRequestedStatus, canDismiss: true } }
export const Dismissing: Story = {
  args: { status: changesRequestedStatus, canDismiss: true, dismissing: 9 },
}
export const DismissFailed: Story = {
  args: {
    status: changesRequestedStatus,
    canDismiss: true,
    dismissing: 9,
    error: 'Only repository administrators can dismiss reviews.',
  },
}
export const SubmitFailed: Story = { args: { error: 'Could not save the review.' } }
export const UnsentDismissMessage: Story = {
  args: {
    status: changesRequestedStatus,
    canDismiss: true,
    dismissing: 9,
    message: 'The change was reworked.',
  },
}

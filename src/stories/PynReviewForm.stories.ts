import type { Meta, StoryObj } from '@storybook/vue3'
import PynReviewForm from '../components/PynReviewForm.vue'

const meta: Meta<typeof PynReviewForm> = {
  title: 'Pull requests/PynReviewForm',
  component: PynReviewForm,
  args: { canApprove: true },
}
export default meta
type Story = StoryObj<typeof PynReviewForm>

export const Closed: Story = {}
export const WithPending: Story = { args: { pending: 2 } }
export const Open: Story = { args: { adding: true } }
export const OpenWithPending: Story = { args: { adding: true, pending: 2 } }
export const AsAuthor: Story = {
  args: {
    adding: true,
    canApprove: false,
    approveNote: 'Authors cannot approve or request changes on their own pull request.',
  },
}
export const Failed: Story = {
  args: { adding: true, error: 'The head moved since the page loaded. Reload and review again.' },
}
/** The app holds the unsent summary, so it survives a change of tab. */
export const WithUnsentSummary: Story = {
  args: { adding: true, body: 'Two things before this can merge.', verdict: 'request_changes' },
}

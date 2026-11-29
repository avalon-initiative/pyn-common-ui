import type { Meta, StoryObj } from '@storybook/vue3'
import PynReviewRuleSettings from '../components/PynReviewRuleSettings.vue'
import { reviewRule } from './pull-request-data'

const meta: Meta<typeof PynReviewRuleSettings> = {
  title: 'Settings/PynReviewRuleSettings',
  component: PynReviewRuleSettings,
  parameters: { layout: 'padded' },
  args: { rule: reviewRule },
}
export default meta
type Story = StoryObj<typeof PynReviewRuleSettings>

export const Editable: Story = {}
export const Off: Story = {
  args: {
    rule: {
      required_approvals: 0,
      dismiss_stale_approvals: false,
      block_on_requested_changes: false,
    },
  },
}
export const ReadOnly: Story = { args: { readonly: true } }
export const Saving: Story = { args: { busy: true } }
export const Failed: Story = {
  args: { error: 'Only repository administrators can change the review rule.' },
}

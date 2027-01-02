import type { Meta, StoryObj } from '@storybook/vue3'
import PynIssueFields from '../components/PynIssueFields.vue'
import { initialValues } from '../state/issue-form.state'
import { issueTemplates } from './issue-form-data'

const fields = issueTemplates[0]!.fields!

const meta: Meta<typeof PynIssueFields> = {
  title: 'Issues/PynIssueFields',
  component: PynIssueFields,
  args: { fields, modelValue: initialValues(fields) },
  decorators: [() => ({ template: '<div style="max-width: 48rem"><story /></div>' })],
}
export default meta
type Story = StoryObj<typeof PynIssueFields>

export const Empty: Story = {}
export const Missing: Story = { args: { missing: ['version', 'what', 'areas'] } }

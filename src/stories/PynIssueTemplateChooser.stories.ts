import type { Meta, StoryObj } from '@storybook/vue3'
import PynIssueTemplateChooser from '../components/PynIssueTemplateChooser.vue'
import { contactLinks, issueTemplates } from './issue-form-data'

const meta: Meta<typeof PynIssueTemplateChooser> = {
  title: 'Issues/PynIssueTemplateChooser',
  component: PynIssueTemplateChooser,
  args: { open: true, templates: issueTemplates },
}
export default meta
type Story = StoryObj<typeof PynIssueTemplateChooser>

export const Templates: Story = {}
export const TemplatesOnly: Story = { args: { blank: false } }
export const ContactLinks: Story = { args: { contactLinks } }

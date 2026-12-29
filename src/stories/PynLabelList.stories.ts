import type { Meta, StoryObj } from '@storybook/vue3'
import PynLabelList from '../components/PynLabelList.vue'
import { issueLabels } from './issue-data'

const meta: Meta<typeof PynLabelList> = {
  title: 'Issues/PynLabelList',
  component: PynLabelList,
  parameters: { layout: 'padded' },
  args: { labels: issueLabels },
}
export default meta
type Story = StoryObj<typeof PynLabelList>

export const ReadOnly: Story = {}
export const Editable: Story = { args: { canEdit: true } }
export const Creating: Story = { args: { canEdit: true, editing: 'new' } }
export const Editing: Story = {
  args: { canEdit: true, editing: 1, saveError: 'Could not save the label.' },
}
export const Empty: Story = { args: { labels: [], canEdit: true } }
export const Loading: Story = { args: { labels: [], loading: true } }
export const Failed: Story = { args: { labels: [], error: 'Could not load labels.' } }
export const Narrow: Story = {
  args: { canEdit: true },
  decorators: [() => ({ template: '<div style="width: 22rem"><story /></div>' })],
}

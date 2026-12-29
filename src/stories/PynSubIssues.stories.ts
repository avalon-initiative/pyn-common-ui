import type { Meta, StoryObj } from '@storybook/vue3'
import PynSubIssues from '../components/PynSubIssues.vue'
import { subIssues } from './issue-data'

const meta: Meta<typeof PynSubIssues> = {
  title: 'Issues/PynSubIssues',
  component: PynSubIssues,
  parameters: { layout: 'padded' },
  args: { items: subIssues, owner: 'acme', name: 'castle-quest' },
}
export default meta
type Story = StoryObj<typeof PynSubIssues>

export const Reader: Story = {}
export const Editor: Story = { args: { canEdit: true, canCreate: true } }
export const Adding: Story = {
  args: { canEdit: true, adding: true, reference: '!4', error: 'That issue has a parent.' },
}
export const Empty: Story = { args: { items: [], canEdit: true, canCreate: true } }
export const Narrow: Story = {
  args: { canEdit: true, canCreate: true, busy: true },
  decorators: [() => ({ template: '<div style="width: 22rem"><story /></div>' })],
}

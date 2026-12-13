import type { Meta, StoryObj } from '@storybook/vue3'
import PynOrgAgentSetting from '../components/PynOrgAgentSetting.vue'

const meta: Meta<typeof PynOrgAgentSetting> = {
  title: 'Organizations/PynOrgAgentSetting',
  component: PynOrgAgentSetting,
  args: { allowed: true },
}
export default meta
type Story = StoryObj<typeof PynOrgAgentSetting>

export const Allowed: Story = {}
export const Blocked: Story = { args: { allowed: false } }
export const Busy: Story = { args: { busy: true } }
export const ReadOnly: Story = { args: { readonly: true } }
export const Refused: Story = { args: { error: 'Only an owner can change this.' } }

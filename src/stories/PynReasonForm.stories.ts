import type { Meta, StoryObj } from '@storybook/vue3'
import PynReasonForm from '../components/PynReasonForm.vue'

const meta: Meta<typeof PynReasonForm> = {
  title: 'Repository/PynReasonForm',
  component: PynReasonForm,
  args: { label: 'Reason for unlocking Content/Maps/Main.umap' },
}
export default meta
type Story = StoryObj<typeof PynReasonForm>

export const ForceUnlock: Story = {}
export const ForceRelease: Story = { args: { confirmLabel: 'Force release' } }
export const Busy: Story = { args: { busy: true } }

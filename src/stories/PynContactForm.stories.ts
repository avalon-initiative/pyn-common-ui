import type { Meta, StoryObj } from '@storybook/vue3'
import PynContactForm from '../components/PynContactForm.vue'
import { directoryCard } from './directory-data'

const meta: Meta<typeof PynContactForm> = {
  title: 'Organization/PynContactForm',
  component: PynContactForm,
  args: { contact: directoryCard.contact },
}
export default meta
type Story = StoryObj<typeof PynContactForm>

export const Default: Story = {}
export const Empty: Story = { args: { contact: {} } }
export const Saved: Story = { args: { success: 'Contact details saved.' } }
export const Failed: Story = { args: { error: 'Phone is too long.' } }

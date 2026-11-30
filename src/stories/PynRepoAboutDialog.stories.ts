import type { Meta, StoryObj } from '@storybook/vue3'
import PynRepoAboutDialog from '../components/PynRepoAboutDialog.vue'

const meta: Meta<typeof PynRepoAboutDialog> = {
  title: 'Browse/PynRepoAboutDialog',
  component: PynRepoAboutDialog,
  args: {
    open: true,
    description: 'An action game about a haunted castle.',
    topics: ['unreal', 'game'],
    links: [{ name: 'Site', url: 'https://castle-quest.example.com' }],
  },
}
export default meta
type Story = StoryObj<typeof PynRepoAboutDialog>

export const Default: Story = {}
export const Empty: Story = { args: { description: null, topics: [], links: [] } }
export const TwoLinks: Story = {
  args: {
    links: [
      { name: 'Site', url: 'https://castle-quest.example.com' },
      { name: 'Docs', url: 'https://docs.castle-quest.example.com' },
    ],
  },
}
export const Saving: Story = { args: { busy: true } }
export const Failed: Story = { args: { error: 'The server rejected the link.' } }

/** Save with a link missing its URL and another with credentials: both fields show their error. */
export const Invalid: Story = {
  args: {
    links: [
      { name: 'Docs', url: '' },
      { name: 'Site', url: 'https://user:secret@castle-quest.example.com' },
    ],
  },
  play: async () => {
    await new Promise((resolve) => setTimeout(resolve))
    document.querySelector<HTMLButtonElement>('[data-about-save]')?.click()
  },
}
export const Narrow: Story = { globals: { viewport: { value: 'mobile1' } } }

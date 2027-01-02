import type { Meta, StoryObj } from '@storybook/vue3'
import PynContactCard from '../components/PynContactCard.vue'
import { directoryCard, teamHref } from './directory-data'

const meta: Meta<typeof PynContactCard> = {
  title: 'Organization/PynContactCard',
  component: PynContactCard,
  args: { open: true, card: directoryCard, teamHref },
}
export default meta
type Story = StoryObj<typeof PynContactCard>

export const Default: Story = {}
export const ChatLink: Story = {
  args: { card: { ...directoryCard, contact: { chat: 'https://chat.example/alice' } } },
}
export const Empty: Story = { args: { card: { ...directoryCard, teams: [], contact: {} } } }
export const Loading: Story = { args: { card: null, loading: true } }

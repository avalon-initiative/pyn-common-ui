import type { Meta, StoryObj } from '@storybook/vue3'
import PynAgents from '../components/PynAgents.vue'
import { agentCreated, agentList, agentNow, agentRepos } from './agent-data'

const meta: Meta<typeof PynAgents> = {
  title: 'Account/PynAgents',
  component: PynAgents,
  args: { agents: agentList, repos: agentRepos, now: agentNow },
}
export default meta
type Story = StoryObj<typeof PynAgents>

/** Active, expiring soon, expired and revoked agents; the lock count opens its locks. */
export const WithAgents: Story = {}
export const Empty: Story = { args: { agents: [] } }
export const Adding: Story = { args: { adding: true } }
export const AddingFirst: Story = { args: { agents: [], adding: true } }
export const JustCreated: Story = { args: { created: agentCreated } }
export const Busy: Story = { args: { busy: true } }
export const Refused: Story = { args: { error: 'Could not reach the server. Try again.' } }
export const NameInUse: Story = {
  args: { adding: true, errors: { name: 'You already have an agent named agent-1.' } },
}

/** Each lock an agent holds offers Take over beside Release. */
export const TakeOver: Story = { args: { takeable: true, tokensHref: '/settings/tokens' } }

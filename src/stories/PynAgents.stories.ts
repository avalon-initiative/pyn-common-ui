import type { Meta, StoryObj } from '@storybook/vue3'
import PynAgents from '../components/PynAgents.vue'
import { agentCreated, agentList, agentNow } from './agent-data'

const meta: Meta<typeof PynAgents> = {
  title: 'Account/PynAgents',
  component: PynAgents,
  args: { agents: agentList, now: agentNow },
}
export default meta
type Story = StoryObj<typeof PynAgents>

/** Active, expiring soon, expired and revoked agents; the lock count opens its locks. */
export const WithAgents: Story = {}
export const Empty: Story = { args: { agents: [] } }
export const JustCreated: Story = { args: { created: agentCreated } }
export const Busy: Story = { args: { busy: true } }
export const Refused: Story = { args: { error: 'Could not reach the server. Try again.' } }

/** Each lock an agent holds offers Take over beside Release. */
export const TakeOver: Story = { args: { takeable: true, tokensHref: '/settings/tokens' } }

const pinned = (scheme: 'light' | 'dark'): Story => ({
  render: (args) => ({
    components: { PynAgents },
    setup: () => ({ args }),
    template: `<div style="color-scheme: ${scheme}; background: var(--pyn-bg); color: var(--pyn-text); padding: 1rem"><PynAgents v-bind="args" /></div>`,
  }),
})
export const Light: Story = pinned('light')
export const Dark: Story = pinned('dark')
export const Phone: Story = { ...pinned('light'), globals: { viewport: { value: 'mobile1' } } }

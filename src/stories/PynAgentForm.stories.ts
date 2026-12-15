import type { Meta, StoryObj } from '@storybook/vue3'
import PynAgentForm from '../components/PynAgentForm.vue'
import { agentNow, agentRepos } from './agent-data'

const meta: Meta<typeof PynAgentForm> = {
  title: 'Account/PynAgentForm',
  component: PynAgentForm,
  args: { repos: agentRepos, now: agentNow.toISOString() },
}
export default meta
type Story = StoryObj<typeof PynAgentForm>

const click = (root: HTMLElement, selector: string) =>
  (root.querySelector(selector) as HTMLElement | null)?.click()

/** Only chosen repositories (none yet), read only, 30 days. */
export const Default: Story = {}
export const AllRepositories: Story = {
  play: ({ canvasElement }) => click(canvasElement, 'input[type=radio][value=all]'),
}
export const ReadAndWrite: Story = {
  play: ({ canvasElement }) => click(canvasElement, '[data-access] input[value=write]'),
}
export const Custom: Story = {
  play: ({ canvasElement }) => click(canvasElement, '[data-access] input[value=custom]'),
}
/** Shows the warning; creating asks a second time. */
export const FullAccess: Story = {
  play: ({ canvasElement }) => click(canvasElement, '[data-access] input[value=full]'),
}
export const Busy: Story = { args: { busy: true } }
export const NameInUse: Story = {
  args: { errors: { name: 'You already have an agent named agent-1.' } },
}
export const Refused: Story = { args: { error: 'Could not reach the server. Try again.' } }

const pinned = (scheme: 'light' | 'dark'): Story => ({
  render: (args) => ({
    components: { PynAgentForm },
    setup: () => ({ args }),
    template: `<div style="color-scheme: ${scheme}; background: var(--pyn-bg); color: var(--pyn-text); padding: 1rem"><PynAgentForm v-bind="args" /></div>`,
  }),
})
export const Light: Story = pinned('light')
export const Dark: Story = pinned('dark')
export const Phone: Story = { ...pinned('light'), globals: { viewport: { value: 'mobile1' } } }

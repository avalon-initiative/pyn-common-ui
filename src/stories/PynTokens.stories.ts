import type { Meta, StoryObj } from '@storybook/vue3'
import PynTokens from '../components/PynTokens.vue'
import { expiredToken, signInToken, tokenList, tokenNow } from './token-data'

const meta: Meta<typeof PynTokens> = {
  title: 'Account/PynTokens',
  component: PynTokens,
  args: { now: new Date(tokenNow) },
}
export default meta
type Story = StoryObj<typeof PynTokens>

const all = [...tokenList, expiredToken, signInToken]

/** Own tokens and command-line sign-ins in two lists; revoked and expired ones sit under a disclosure. */
export const WithTokens: Story = { args: { tokens: all } }
export const OnlyLive: Story = { args: { tokens: [tokenList[0]!] } }
export const NoTokens: Story = { args: { tokens: [] } }
export const JustCreated: Story = { args: { tokens: tokenList, secret: 'pyn_3f9c0d5b7a1e48d2' } }
export const Refused: Story = { args: { tokens: tokenList, error: 'Could not revoke the token.' } }
export const WithLinks: Story = {
  args: { tokens: tokenList, newHref: '/settings/tokens/new', agentsHref: '/settings/agents' },
}

function openDisclosure(scheme: 'light' | 'dark' = 'light'): Story {
  return {
    args: { tokens: all },
    render: (args) => ({
      components: { PynTokens },
      setup: () => ({ args }),
      mounted() {
        this.$el.querySelectorAll('details').forEach((d: HTMLDetailsElement) => (d.open = true))
      },
      template: `<div style="color-scheme: ${scheme}; background: var(--pyn-bg); color: var(--pyn-text); padding: 1rem"><PynTokens v-bind="args" /></div>`,
    }),
  }
}

const pinned = (scheme: 'light' | 'dark'): Story => ({
  args: { tokens: all },
  render: (args) => ({
    components: { PynTokens },
    setup: () => ({ args }),
    template: `<div style="color-scheme: ${scheme}; background: var(--pyn-bg); color: var(--pyn-text); padding: 1rem"><PynTokens v-bind="args" /></div>`,
  }),
})
/** The disclosure of revoked and expired tokens, open. */
export const OpenDisclosure: Story = openDisclosure()
export const OpenDisclosureDark: Story = openDisclosure('dark')
export const OpenDisclosurePhone: Story = {
  ...openDisclosure(),
  globals: { viewport: { value: 'mobile1' } },
}
export const Light: Story = pinned('light')
export const Dark: Story = pinned('dark')
export const Phone: Story = { ...pinned('light'), globals: { viewport: { value: 'mobile1' } } }

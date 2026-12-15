import type { Meta, StoryObj } from '@storybook/vue3'
import PynTokenForm from '../components/PynTokenForm.vue'
import { manyRepos } from './picker-data'
import { tokenNow, tokenOwners, tokenRepos } from './token-data'

const meta: Meta<typeof PynTokenForm> = {
  title: 'Account/PynTokenForm',
  component: PynTokenForm,
  args: { owners: tokenOwners, repos: tokenRepos, now: tokenNow },
}
export default meta
type Story = StoryObj<typeof PynTokenForm>

export const Default: Story = {}
export const Busy: Story = { args: { busy: true } }
export const Refused: Story = { args: { error: 'not_org_owner: you are not an owner of acme' } }
export const OneOwner: Story = { args: { owners: [tokenOwners[0]] } }

const pinned = (scheme: 'light' | 'dark'): Story => ({
  render: (args) => ({
    components: { PynTokenForm },
    setup: () => ({ args }),
    template: `<div style="color-scheme: ${scheme}; background: var(--pyn-bg); color: var(--pyn-text); padding: 1rem"><PynTokenForm v-bind="args" /></div>`,
  }),
})
export const Light: Story = pinned('light')
export const Dark: Story = pinned('dark')
export const Phone: Story = { ...pinned('light'), globals: { viewport: { value: 'mobile1' } } }
/** Hundreds of repositories behind the picker. */
export const ManyRepositories: Story = {
  args: { repos: manyRepos, hasMoreRepos: true },
  play: ({ canvasElement }) =>
    (canvasElement.querySelector('input[value=selected]') as HTMLElement | null)?.click(),
}

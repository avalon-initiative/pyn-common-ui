import type { Meta, StoryObj } from '@storybook/vue3'
import PynButton from '../components/PynButton.vue'

const meta: Meta<typeof PynButton> = {
  title: 'Pyn/Button',
  component: PynButton,
  args: { label: 'Check out' },
}
export default meta

type Story = StoryObj<typeof PynButton>

export const Primary: Story = { args: { variant: 'primary' } }
export const Secondary: Story = { args: { variant: 'secondary' } }
export const Danger: Story = { args: { variant: 'danger', label: 'Release lock' } }
export const Disabled: Story = { args: { disabled: true } }
export const Large: Story = { args: { size: 'lg', label: 'Sign up' } }

/** With `href` it is a link that looks like a button: it navigates, so it keeps link semantics. */
export const Link: Story = { args: { href: '#signup', label: 'Sign up' } }
export const LinkSecondary: Story = {
  args: { href: '#docs', variant: 'secondary', label: 'Read the docs' },
}
export const LinkLarge: Story = {
  render: () => ({
    components: { PynButton },
    template: `
      <div style="display:flex;flex-wrap:wrap;gap:var(--pyn-space-3)">
        <PynButton href="#signup" size="lg" label="Sign up" />
        <PynButton href="#docs" size="lg" variant="secondary" label="Read the docs" />
      </div>`,
  }),
}
export const Block: Story = {
  render: () => ({
    components: { PynButton },
    template: `<div style="max-width:20rem"><PynButton href="#signup" block label="Sign up" /></div>`,
  }),
}
/** A disabled link has nowhere to go, so it renders a disabled button. */
export const LinkDisabled: Story = { args: { href: '#signup', disabled: true, label: 'Sign up' } }

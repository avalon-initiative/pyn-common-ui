import type { Meta, StoryObj } from '@storybook/vue3'
import PynLogo from '../components/PynLogo.vue'

const meta: Meta<typeof PynLogo> = {
  title: 'Shell/PynLogo',
  component: PynLogo,
  args: { variant: 'mark', size: 64 },
  argTypes: {
    variant: { control: 'inline-radio', options: ['mark', 'full', 'icon'] },
    layout: { control: 'inline-radio', options: ['horizontal', 'stacked'] },
    tone: { control: 'inline-radio', options: ['auto', 'light', 'dark'] },
  },
}
export default meta
type Story = StoryObj<typeof PynLogo>

export const Mark: Story = {}
export const Horizontal: Story = { args: { variant: 'full', size: 48 } }
export const Stacked: Story = { args: { variant: 'full', layout: 'stacked', size: 160 } }
export const Compact: Story = { args: { compact: true, size: 20 } }
export const AppIcon: Story = { args: { variant: 'icon', size: 96 } }

// A pinned tone ignores the theme, for a logo on a fixed background.
export const OnFixedDark: Story = {
  args: { variant: 'full', tone: 'dark', size: 40 },
  render: (args) => ({
    components: { PynLogo },
    setup: () => ({ args }),
    template:
      '<div style="padding: 1rem; background: var(--pyn-bg-inset); color-scheme: dark"><PynLogo v-bind="args" /></div>',
  }),
}

export const Sizes: Story = {
  render: () => ({
    components: { PynLogo },
    setup: () => ({ sizes: [16, 24, 32, 48] }),
    template:
      '<div style="display: flex; align-items: end; gap: 1rem"><PynLogo v-for="s in sizes" :key="s" compact :size="s" /><PynLogo variant="icon" :size="48" /></div>',
  }),
}

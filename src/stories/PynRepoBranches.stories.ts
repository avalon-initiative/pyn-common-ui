import type { Meta, StoryObj } from '@storybook/vue3'
import PynRepoBranches from '../components/PynRepoBranches.vue'

const meta: Meta<typeof PynRepoBranches> = {
  title: 'Pyn/PynRepoBranches',
  component: PynRepoBranches,
  args: {
    defaultBranch: 'main',
    branches: [
      { name: 'main', isDefault: true, updatedAt: '2026-10-08T10:00:00Z' },
      { name: 'feature/locks', ahead: 2, behind: 1 },
    ],
    href: '#branches',
    now: new Date('2026-10-08T12:00:00Z'),
  },
}
export default meta
type Story = StoryObj<typeof PynRepoBranches>

export const WithBranches: Story = {}
export const DefaultOnly: Story = { args: { branches: [] } }

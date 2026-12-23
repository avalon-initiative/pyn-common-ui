import type { Meta, StoryObj } from '@storybook/vue3'
import PynLatestChange from '../components/PynLatestChange.vue'
import type { Revision } from '../types/repo.types'

const change: Revision = {
  id: 61,
  path: 'levels/castle.json',
  author: 'alice',
  message: 'Update castle layout',
  created_at: '2026-10-08T10:00:00Z',
  commit: 'abcdef0123456789',
  mode: 'shared',
}

const meta: Meta<typeof PynLatestChange> = {
  title: 'Pyn/PynLatestChange',
  component: PynLatestChange,
  args: { change, now: new Date('2026-10-08T12:00:00Z') },
}
export default meta
type Story = StoryObj<typeof PynLatestChange>

export const WithHistory: Story = { args: { historyHref: '#history' } }
export const RevisionOnly: Story = {
  args: { change: { ...change, commit: null, mode: 'exclusive' } },
}
export const Unnumbered: Story = { args: { change: { ...change, id: null } } }
export const WithDescription: Story = {
  args: {
    change: {
      ...change,
      message: 'Update castle layout\n\nMoved the gate two tiles left.\nThe old path stays.\n',
    },
  },
}

import type { Meta, StoryObj } from '@storybook/vue3'
import PynActingAsBanner from '../components/PynActingAsBanner.vue'
import { activeAccessSession } from './access-session-data'

const meta: Meta<typeof PynActingAsBanner> = {
  title: 'Admin/PynActingAsBanner',
  component: PynActingAsBanner,
  args: {
    user: 'alice',
    session: activeAccessSession,
    now: new Date('2026-11-20T09:18:00Z'),
  },
}
export default meta
type Story = StoryObj<typeof PynActingAsBanner>

export const Running: Story = {}
export const AlmostOver: Story = { args: { now: new Date('2026-11-20T09:57:00Z') } }
export const Ending: Story = { args: { busy: true } }
export const Failed: Story = { args: { error: 'Could not end the session.' } }

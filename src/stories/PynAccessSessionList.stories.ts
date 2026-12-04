import type { Meta, StoryObj } from '@storybook/vue3'
import PynAccessSessionList from '../components/PynAccessSessionList.vue'
import { accessSessions } from './access-session-data'

const meta: Meta<typeof PynAccessSessionList> = {
  title: 'Admin/PynAccessSessionList',
  component: PynAccessSessionList,
  args: { sessions: accessSessions },
}
export default meta
type Story = StoryObj<typeof PynAccessSessionList>

export const WithSessions: Story = {}
export const Empty: Story = { args: { sessions: [] } }
export const Refused: Story = { args: { error: 'the session already ended' } }

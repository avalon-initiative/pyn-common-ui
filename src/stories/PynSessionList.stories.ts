import type { Meta, StoryObj } from '@storybook/vue3'
import PynSessionList from '../components/PynSessionList.vue'
import { currentSession, sessionList } from './session-data'

const meta: Meta<typeof PynSessionList> = {
  title: 'Account/PynSessionList',
  component: PynSessionList,
  args: { sessions: sessionList },
}
export default meta
type Story = StoryObj<typeof PynSessionList>

export const Several: Story = {}
export const OnlyCurrent: Story = { args: { sessions: [currentSession] } }
export const Loading: Story = { args: { sessions: [], loading: true } }
export const Empty: Story = { args: { sessions: [] } }
export const Failed: Story = { args: { sessions: [], error: 'Could not load your sessions.' } }
export const ConfirmingEnd: Story = { args: { ending: sessionList[1].id } }
export const ConfirmingCurrent: Story = { args: { ending: currentSession.id } }
export const ConfirmingEverywhere: Story = { args: { endingAll: true } }
export const Refused: Story = {
  args: { endingAll: true, dialogError: 'The server could not be reached.' },
}

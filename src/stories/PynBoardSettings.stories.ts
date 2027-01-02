import type { Meta, StoryObj } from '@storybook/vue3'
import PynBoardSettings from '../components/PynBoardSettings.vue'
import { boardSettings } from './board-data'

const meta: Meta<typeof PynBoardSettings> = {
  title: 'Boards/PynBoardSettings',
  component: PynBoardSettings,
  args: { open: true, settings: boardSettings },
}
export default meta
type Story = StoryObj<typeof PynBoardSettings>

export const Settings: Story = {}
export const Loading: Story = { args: { settings: undefined } }
export const Refused: Story = { args: { error: 'Only an owner may change these.' } }

import type { Meta, StoryObj } from '@storybook/vue3'
import PynModeExplainer from '../components/PynModeExplainer.vue'
import { modePaths, policy } from './platform-data'

const meta: Meta<typeof PynModeExplainer> = {
  title: 'Public/PynModeExplainer',
  component: PynModeExplainer,
  args: { policy, paths: modePaths },
}
export default meta
type Story = StoryObj<typeof PynModeExplainer>

export const Default: Story = {}
export const NothingLocked: Story = {
  args: { paths: modePaths.map(({ path, mode }) => ({ path, mode })), pathsLabel: 'Work tree' },
}

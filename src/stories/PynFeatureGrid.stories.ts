import type { Meta, StoryObj } from '@storybook/vue3'
import PynFeatureGrid from '../components/PynFeatureGrid.vue'
import { featureItems } from './platform-data'

const meta: Meta<typeof PynFeatureGrid> = {
  title: 'Public/PynFeatureGrid',
  component: PynFeatureGrid,
  args: { items: featureItems },
}
export default meta
type Story = StoryObj<typeof PynFeatureGrid>

export const ThreeColumns: Story = {}
export const TwoColumns: Story = { args: { columns: 2, items: featureItems.slice(0, 4) } }
export const WithoutIcons: Story = {
  args: { items: featureItems.map(({ icon: _icon, ...rest }) => rest) },
}

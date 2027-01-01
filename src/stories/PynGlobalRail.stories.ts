import type { Meta, StoryObj } from '@storybook/vue3'
import PynGlobalRail from '../components/PynGlobalRail.vue'
import { globalItems, repoGroups } from './nav-data'

const meta: Meta<typeof PynGlobalRail> = {
  title: 'Shell/PynGlobalRail',
  component: PynGlobalRail,
  parameters: { layout: 'fullscreen' },
}
export default meta
type Story = StoryObj<typeof PynGlobalRail>

export const Default: Story = { args: { items: globalItems, current: 'repos' } }

/** The sidebar folded in: hovering or focusing a Plan icon opens the group's card. */
export const Collapsed: Story = {
  args: {
    items: globalItems,
    current: 'repos',
    collapsed: true,
    sections: repoGroups,
    sectionCurrent: 'code',
    sectionsLabel: 'forge-game',
  },
}

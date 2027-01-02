import { ref } from 'vue'
import type { Meta, StoryObj } from '@storybook/vue3'
import PynBoardViewMenu from '../components/PynBoardViewMenu.vue'
import { viewFields, viewSettings } from './board-views-data'

const meta: Meta<typeof PynBoardViewMenu> = {
  title: 'Boards/PynBoardViewMenu',
  component: PynBoardViewMenu,
  parameters: { layout: 'padded' },
  args: { view: viewSettings, fields: viewFields, canManage: true },
  render: (args) => ({
    components: { PynBoardViewMenu },
    setup() {
      const view = ref(args.view)
      return { args, view }
    },
    template: `<div style="min-height: 34rem"><PynBoardViewMenu v-bind="args" v-model:view="view" /></div>`,
  }),
}
export default meta
type Story = StoryObj<typeof PynBoardViewMenu>

export const Saved: Story = {}
export const Unsaved: Story = { args: { dirty: true } }
export const Saving: Story = { args: { dirty: true, saving: true } }
export const Reader: Story = { args: { dirty: true, canManage: false } }
export const Open: Story = {
  play: ({ canvasElement }) => {
    canvasElement.querySelector<HTMLButtonElement>('[data-view]')?.click()
  },
}
export const NothingToSlice: Story = {
  args: { fields: viewFields.map((f) => ({ ...f, sliceable: false })) },
}

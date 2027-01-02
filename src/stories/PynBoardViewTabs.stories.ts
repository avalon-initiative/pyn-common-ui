import { ref } from 'vue'
import type { Meta, StoryObj } from '@storybook/vue3'
import PynBoardViewTabs from '../components/PynBoardViewTabs.vue'
import { movedIds } from '../state/board-view.state'
import { boardViews } from './board-views-data'

const meta: Meta<typeof PynBoardViewTabs> = {
  title: 'Boards/PynBoardViewTabs',
  component: PynBoardViewTabs,
  parameters: { layout: 'padded' },
  args: { views: boardViews, active: 'sprint', canManage: true },
  render: (args) => ({
    components: { PynBoardViewTabs },
    setup() {
      const views = ref([...args.views])
      const active = ref(args.active)
      const rename = ({ id, name }: { id: string; name: string }) =>
        (views.value = views.value.map((v) => (v.id === id ? { ...v, name } : v)))
      const reorder = (ids: string[]) =>
        (views.value = ids.map((id) => views.value.find((v) => v.id === id)!))
      let made = 0
      const add = (from?: string) => {
        const at = views.value.findIndex((v) => v.id === (from ?? active.value))
        const id = `new-${++made}`
        const view = { ...views.value[at]!, id, name: from ? 'Copy' : 'New view' }
        const ids = [...views.value, view].map((v) => v.id)
        views.value = [...views.value, view]
        reorder(movedIds(ids, ids.length - 1, at + 1))
        active.value = id
      }
      const remove = (id: string) => {
        const at = views.value.findIndex((v) => v.id === id)
        views.value = views.value.filter((v) => v.id !== id)
        active.value = views.value[Math.max(0, at - 1)]!.id
      }
      return { args, views, active, rename, reorder, add, remove }
    },
    template: `<PynBoardViewTabs v-bind="args" :views="views" v-model:active="active" @rename="rename"
      @reorder="reorder" @duplicate="add" @create="add()" @delete="remove" />`,
  }),
}
export default meta
type Story = StoryObj<typeof PynBoardViewTabs>

export const Manager: Story = {}
export const Unsaved: Story = { args: { dirty: true } }
export const Reader: Story = { args: { canManage: false, dirty: true } }
export const OneView: Story = { args: { views: [boardViews[0]!], active: 'backlog' } }
export const Narrow: Story = {
  parameters: { viewport: { defaultViewport: 'mobile1' } },
  args: { dirty: true },
}

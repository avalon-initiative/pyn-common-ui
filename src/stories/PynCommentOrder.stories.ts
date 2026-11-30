import type { Meta, StoryObj } from '@storybook/vue3'
import { ref } from 'vue'
import PynCommentOrder from '../components/PynCommentOrder.vue'
import type { CommentOrder } from '../types/pull-request.types'

const meta: Meta<typeof PynCommentOrder> = {
  title: 'Shell/PynCommentOrder',
  component: PynCommentOrder,
  args: { order: 'oldest_first' },
}
export default meta
type Story = StoryObj<typeof PynCommentOrder>

export const OldestFirst: Story = {}
export const NewestFirst: Story = { args: { order: 'newest_first' } }
export const Busy: Story = { args: { busy: true } }
export const Refused: Story = { args: { error: 'The preference could not be saved.' } }

/** Applies each change the way the server answers it. */
export const Interactive: Story = {
  render: (args) => ({
    components: { PynCommentOrder },
    setup() {
      const order = ref<CommentOrder>('oldest_first')
      return { args, order }
    },
    template: '<PynCommentOrder v-bind="args" :order="order" @change="order = $event" />',
  }),
}

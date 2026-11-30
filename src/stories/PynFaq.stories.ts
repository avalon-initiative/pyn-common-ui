import type { Meta, StoryObj } from '@storybook/vue3'
import PynFaq from '../components/PynFaq.vue'
import { faq } from './public-page-data'

const meta: Meta<typeof PynFaq> = {
  title: 'Public/PynFaq',
  component: PynFaq,
  args: { items: faq },
}
export default meta
type Story = StoryObj<typeof PynFaq>

export const Default: Story = {}

/** The `answer` slot renders rich answers. */
export const RichAnswer: Story = {
  render: (args) => ({
    components: { PynFaq },
    setup: () => ({ args }),
    template: `
      <PynFaq v-bind="args">
        <template #answer="{ item }"><p>{{ item.answer }} <a href="#">A link</a>.</p></template>
      </PynFaq>`,
  }),
}

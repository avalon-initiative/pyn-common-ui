import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { provide } from 'vue'
import PynRefText from '../components/PynRefText.vue'
import { refHrefKey } from '../state/refs.state'

const meta: Meta<typeof PynRefText> = {
  title: 'PynRefText',
  component: PynRefText,
  decorators: [
    (story) => ({
      components: { story },
      setup() {
        provide(refHrefKey, (r) => `#/${r.kind}s/${r.number}`)
      },
      template: '<p><story /></p>',
    }),
  ],
}
export default meta

export const Default: StoryObj<typeof PynRefText> = {
  args: { text: 'Merge pull request #12 from alex/lighting, closes #7 and follows !9.' },
}

import type { Meta, StoryObj } from '@storybook/vue3'
import PynI18nT from '../components/PynI18nT.vue'

const meta: Meta<typeof PynI18nT> = {
  title: 'Pyn/I18nT',
  component: PynI18nT,
  args: { keypath: 'accountPendingDeletion.account' },
  render: (args) => ({
    components: { PynI18nT },
    setup: () => ({ args }),
    template: `<PynI18nT v-bind="args"><template #user><strong>alice</strong></template></PynI18nT>`,
  }),
}
export default meta
type Story = StoryObj<typeof PynI18nT>

/** One message with the marked part in a slot named after its placeholder; switch the language in the toolbar. */
export const Default: Story = {}

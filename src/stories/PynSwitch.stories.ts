import type { Meta, StoryObj } from '@storybook/vue3'
import { ref } from 'vue'
import PynSwitch from '../components/PynSwitch.vue'

const meta: Meta<typeof PynSwitch> = {
  title: 'Forms/PynSwitch',
  component: PynSwitch,
  args: { label: 'Create as draft', modelValue: false },
  render: (args) => ({
    components: { PynSwitch },
    setup: () => ({ args, on: ref(args.modelValue) }),
    template: '<PynSwitch v-bind="args" v-model="on" />',
  }),
}
export default meta
type Story = StoryObj<typeof PynSwitch>

export const Off: Story = {}
export const On: Story = { args: { modelValue: true } }
export const Disabled: Story = { args: { disabled: true } }
export const DisabledOn: Story = { args: { disabled: true, modelValue: true } }
export const Unlabelled: Story = {
  render: () => ({
    components: { PynSwitch },
    setup: () => ({ on: ref(true) }),
    template: '<PynSwitch v-model="on" aria-label="Notifications" />',
  }),
}

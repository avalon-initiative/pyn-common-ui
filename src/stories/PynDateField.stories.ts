import type { Meta, StoryObj } from '@storybook/vue3'
import PynDateField from '../components/PynDateField.vue'

const meta: Meta<typeof PynDateField> = {
  title: 'Forms/PynDateField',
  component: PynDateField,
  args: { label: 'Due date', modelValue: '2027-01-15', now: new Date(2027, 0, 2) },
  decorators: [() => ({ template: '<div style="max-width: 20rem"><story /></div>' })],
}
export default meta
type Story = StoryObj<typeof PynDateField>

const openCalendar = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  canvasElement.querySelector<HTMLButtonElement>('[aria-haspopup="dialog"]')!.click()
}

export const Default: Story = {}
export const Open: Story = { play: openCalendar }
export const Range: Story = { args: { min: '2027-01-05', max: '2027-01-22' }, play: openCalendar }
export const OutOfRange: Story = { args: { min: '2027-02-01' } }
export const Empty: Story = { args: { modelValue: '', optional: true } }
export const Error: Story = { args: { modelValue: '', error: 'Choose a date.', required: true } }
export const Disabled: Story = { args: { disabled: true } }

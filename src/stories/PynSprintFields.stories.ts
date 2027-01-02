import type { Meta, StoryObj } from '@storybook/vue3'
import PynSprintFields from '../components/PynSprintFields.vue'

const meta: Meta<typeof PynSprintFields> = {
  title: 'Boards/PynSprintFields',
  component: PynSprintFields,
  args: { title: 'Sprint 4', startsOn: '2027-01-18', endsOn: '2027-01-31', problems: {} },
  decorators: [
    () => ({
      template:
        '<div style="display: flex; flex-direction: column; gap: 0.75rem; max-width: 20rem"><story /></div>',
    }),
  ],
}
export default meta
type Story = StoryObj<typeof PynSprintFields>

export const Default: Story = {}
export const Problems: Story = {
  args: {
    title: '',
    endsOn: '',
    problems: { title: 'Give the sprint a name.', end: 'Choose a date.' },
  },
}

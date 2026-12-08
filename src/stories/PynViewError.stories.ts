import type { Meta, StoryObj } from '@storybook/vue3'
import PynViewError from '../components/PynViewError.vue'

const meta: Meta<typeof PynViewError> = {
  title: 'Layout/PynViewError',
  component: PynViewError,
}
export default meta

export const Default: StoryObj<typeof PynViewError> = {
  render: () => ({
    components: { PynViewError },
    template: '<PynViewError>Could not load the repositories.</PynViewError>',
  }),
}

export const Dismissible: StoryObj<typeof PynViewError> = {
  render: () => ({
    components: { PynViewError },
    template:
      '<PynViewError dismissible>The passkey could not be verified. Try again, or use another passkey.</PynViewError>',
  }),
}

export const CentredContainer: StoryObj<typeof PynViewError> = {
  render: () => ({
    components: { PynViewError },
    template: `
      <div style="text-align: center; max-width: 22rem">
        <PynViewError>Could not load the collaborators.</PynViewError>
        <PynViewError dismissible persistent>
          Could not load the collaborators because the server did not answer in time. Check the connection and try again.
        </PynViewError>
      </div>`,
  }),
}

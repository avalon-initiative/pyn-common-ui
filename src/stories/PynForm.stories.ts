import type { Meta, StoryObj } from '@storybook/vue3'
import { ref } from 'vue'
import PynButton from '../components/PynButton.vue'
import PynForm from '../components/PynForm.vue'
import PynSection from '../components/PynSection.vue'
import PynSelect from '../components/PynSelect.vue'
import PynTextArea from '../components/PynTextArea.vue'
import PynTextField from '../components/PynTextField.vue'
import { topics } from './public-page-data'

const meta: Meta<typeof PynForm> = {
  title: 'Forms/PynForm',
  component: PynForm,
  args: { submitLabel: 'Send message', note: 'Sample note beside the submit button.' },
}
export default meta
type Story = StoryObj<typeof PynForm>

const fields = {
  components: { PynButton, PynForm, PynSection, PynSelect, PynTextArea, PynTextField },
}

/** A contact-style form composed from the generic fields, inside a public section. */
export const ContactForm: Story = {
  parameters: { layout: 'fullscreen' },
  render: (args) => ({
    ...fields,
    setup: () => ({
      args,
      topics,
      form: ref({ name: '', email: '', topic: '', message: '' }),
    }),
    template: `
      <PynSection heading="Get in touch" lede="A lede paragraph of sample text above the form.">
        <div style="max-width: 36rem">
          <PynForm v-bind="args">
            <PynTextField v-model="form.name" label="Name" autocomplete="name" required />
            <PynTextField v-model="form.email" type="email" label="Email" autocomplete="email" required help="Sample help text under the field." />
            <PynSelect v-model="form.topic" label="Topic" :options="topics" placeholder="Choose a topic" required />
            <PynTextField label="Company" autocomplete="organization" optional />
            <PynTextArea v-model="form.message" label="Message" :maxlength="2000" required />
          </PynForm>
        </div>
      </PynSection>`,
  }),
}

export const Errors: Story = {
  args: { error: 'Sample form-level error.' },
  render: (args) => ({
    ...fields,
    setup: () => ({ args, topics }),
    template: `
      <div style="max-width: 36rem">
        <PynForm v-bind="args">
          <PynTextField type="email" label="Email" model-value="not-an-email" required error="Enter a valid email address." />
          <PynSelect label="Topic" :options="topics" placeholder="Choose a topic" model-value="" required error="Pick a topic." />
        </PynForm>
      </div>`,
  }),
}

export const Busy: Story = {
  args: { busy: true },
  render: ContactForm.render,
  parameters: { layout: 'fullscreen' },
}

export const CustomActions: Story = {
  args: { submitLabel: 'Save', note: undefined, submitSize: 'lg' },
  render: (args) => ({
    ...fields,
    setup: () => ({ args }),
    template: `
      <div style="max-width: 36rem">
        <PynForm v-bind="args">
          <PynTextField label="Name" />
          <template #actions><PynButton label="Cancel" variant="secondary" size="lg" /></template>
        </PynForm>
      </div>`,
  }),
}

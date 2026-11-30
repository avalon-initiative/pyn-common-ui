import type { Meta, StoryObj } from '@storybook/vue3'
import { ref } from 'vue'
import PynCommitEmail from '../components/PynCommitEmail.vue'
import type { CommitEmail, CommitEmailChange } from '../types/account.types'
import { accountEmails, chosenCommitEmail, privateCommitEmail } from './email-data'

const meta: Meta<typeof PynCommitEmail> = {
  title: 'Shell/PynCommitEmail',
  component: PynCommitEmail,
  args: { commitEmail: privateCommitEmail, emails: accountEmails },
}
export default meta
type Story = StoryObj<typeof PynCommitEmail>

/** The default: commits carry the private address. */
export const Private: Story = {}
export const ChosenAddress: Story = { args: { commitEmail: chosenCommitEmail } }
/** Without a verified address the switch stays on. */
export const NoVerifiedAddresses: Story = {
  args: { emails: accountEmails.filter((e) => !e.verified) },
}
export const Busy: Story = { args: { commitEmail: chosenCommitEmail, busy: true } }
export const Refused: Story = {
  args: { commitEmail: chosenCommitEmail, error: 'That address is not verified.' },
}

/** Applies each change the way the server answers it. */
export const Interactive: Story = {
  render: (args) => ({
    components: { PynCommitEmail },
    setup() {
      const commitEmail = ref<CommitEmail>(privateCommitEmail)
      function change(c: CommitEmailChange) {
        const chosen = c.keep_private ? undefined : c.address
        commitEmail.value = {
          ...commitEmail.value,
          keep_private: c.keep_private,
          chosen,
          address: chosen ?? commitEmail.value.private_address,
        }
      }
      return { args, commitEmail, change }
    },
    template: '<PynCommitEmail v-bind="args" :commit-email="commitEmail" @change="change" />',
  }),
}

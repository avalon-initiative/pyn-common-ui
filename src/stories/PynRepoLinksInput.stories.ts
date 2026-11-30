import type { Meta, StoryObj } from '@storybook/vue3'
import { ref } from 'vue'
import PynRepoLinksInput from '../components/PynRepoLinksInput.vue'
import type { RepoLink } from '../types/repo.types'

const meta: Meta<typeof PynRepoLinksInput> = {
  title: 'Forms/PynRepoLinksInput',
  component: PynRepoLinksInput,
  render: (args) => ({
    components: { PynRepoLinksInput },
    setup: () => ({ args, links: ref<RepoLink[]>(args.modelValue ?? []) }),
    template:
      '<div style="max-width: 40rem"><PynRepoLinksInput v-bind="args" v-model="links" /></div>',
  }),
}
export default meta
type Story = StoryObj<typeof PynRepoLinksInput>

export const Empty: Story = {}
export const WithLinks: Story = {
  args: {
    modelValue: [
      { name: 'Site', url: 'https://castle-quest.example.com' },
      { name: 'Docs', url: 'https://docs.castle-quest.example.com' },
    ],
  },
}
export const Disabled: Story = {
  args: { modelValue: [{ name: 'Docs', url: 'https://docs.example.com' }], disabled: true },
}

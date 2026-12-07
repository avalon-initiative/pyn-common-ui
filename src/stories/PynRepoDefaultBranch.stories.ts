import type { Meta, StoryObj } from '@storybook/vue3'
import PynRepoDefaultBranch from '../components/PynRepoDefaultBranch.vue'
import PynSettingsSection from '../components/PynSettingsSection.vue'

const branches = [{ name: 'main', isDefault: true }, { name: 'develop' }, { name: 'release/1.0' }]

const meta: Meta<typeof PynRepoDefaultBranch> = {
  title: 'Repositories/PynRepoDefaultBranch',
  component: PynRepoDefaultBranch,
  args: { current: 'main', branches },
  render: (args) => ({
    components: { PynRepoDefaultBranch, PynSettingsSection },
    setup: () => ({ args }),
    template: `<PynSettingsSection title="Branches" form-width>
      <PynRepoDefaultBranch v-bind="args" />
    </PynSettingsSection>`,
  }),
}
export default meta
type Story = StoryObj<typeof PynRepoDefaultBranch>

export const Default: Story = {}
export const EmptyRepository: Story = { args: { branches: [], empty: true } }
export const Loading: Story = { args: { branches: [], loading: true } }
export const Saving: Story = { args: { busy: true } }
export const ReadOnly: Story = { args: { readonly: true } }
export const PolicyDiffers: Story = {
  args: {
    error:
      'That branch has a different .pyn/pyn.toml. Make the two match before changing the default branch.',
  },
}

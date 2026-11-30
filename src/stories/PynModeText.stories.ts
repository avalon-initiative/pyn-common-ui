import type { Meta, StoryObj } from '@storybook/vue3'
import PynModeText from '../components/PynModeText.vue'

const meta: Meta<typeof PynModeText> = {
  title: 'Public/PynModeText',
  component: PynModeText,
  render: () => ({
    components: { PynModeText },
    template: `
      <div style="display:grid;gap:var(--pyn-space-4)">
        <p style="margin:0;font-size:var(--pyn-text-hero);font-weight:600;line-height:1.1">
          <PynModeText mode="shared">Merge</PynModeText> what can be merged.
          <PynModeText mode="exclusive">Lock</PynModeText> what shouldn't be.
        </p>
        <p style="margin:0">Body text with a <PynModeText mode="shared">shared</PynModeText> word and an <PynModeText mode="exclusive">exclusive</PynModeText> word.</p>
        <p style="margin:0;padding:var(--pyn-space-3);background:var(--pyn-bg-subtle)">On the subtle background: <PynModeText mode="shared">shared</PynModeText> and <PynModeText mode="exclusive">exclusive</PynModeText>.</p>
      </div>`,
  }),
}
export default meta
type Story = StoryObj<typeof PynModeText>

export const Modes: Story = {}

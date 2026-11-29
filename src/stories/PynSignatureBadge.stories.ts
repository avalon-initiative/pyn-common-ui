import type { Meta, StoryObj } from '@storybook/vue3'
import PynSignatureBadge from '../components/PynSignatureBadge.vue'
import {
  badSignature,
  unknownKeySignature,
  unsignedSignature,
  verifiedSignature,
} from './signature-data'

const meta: Meta<typeof PynSignatureBadge> = {
  title: 'Repository/PynSignatureBadge',
  component: PynSignatureBadge,
  args: { verification: verifiedSignature },
}
export default meta
type Story = StoryObj<typeof PynSignatureBadge>

export const Verified: Story = {}
export const UnverifiedUnknownKey: Story = { args: { verification: unknownKeySignature } }
export const UnverifiedBadSignature: Story = { args: { verification: badSignature } }
/** Renders nothing, as does a missing value from an older server. */
export const Unsigned: Story = { args: { verification: unsignedSignature } }

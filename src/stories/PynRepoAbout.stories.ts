import type { Meta, StoryObj } from '@storybook/vue3'
import PynRepoAbout from '../components/PynRepoAbout.vue'
import { longAbout } from './landing-data'

const meta: Meta<typeof PynRepoAbout> = {
  title: 'Browse/PynRepoAbout',
  component: PynRepoAbout,
  args: { description: 'An action game about a haunted castle.' },
}
export default meta
type Story = StoryObj<typeof PynRepoAbout>

export const Default: Story = {}
/** Blank fields are hidden entirely; only the heading stays. */
export const Empty: Story = { args: { description: null } }
/** The pencil beside the heading emits `edit`; the app opens `PynRepoAboutDialog`. */
export const Editable: Story = {
  args: {
    canEdit: true,
    links: [
      { name: 'Site', url: 'https://castle-quest.example.com' },
      { name: 'Docs', url: 'https://docs.castle-quest.example.com/' },
    ],
    topics: ['unreal', 'game'],
  },
}
export const EditableEmpty: Story = { args: { description: null, canEdit: true } }
export const Full: Story = {
  args: {
    links: [{ name: 'Site', url: 'https://castle-quest.example.com' }],
    topics: ['unreal', 'game', 'locking'],
    stars: 12,
    watching: 3,
    forks: 1,
    languages: [
      { name: 'C++', bytes: 812000 },
      { name: 'C#', bytes: 96000 },
      { name: 'HLSL', bytes: 31000 },
      { name: 'Python', bytes: 9000 },
      { name: 'Shell', bytes: 2000 },
    ],
  },
}
export const ManyLanguages: Story = {
  args: {
    languages: [
      { name: 'Rust', bytes: 978000 },
      { name: 'Shell', bytes: 19000 },
      { name: 'TypeScript', bytes: 1200 },
      { name: 'Vue', bytes: 900 },
      { name: 'SCSS', bytes: 400 },
      { name: 'Makefile', bytes: 300 },
      { name: 'Dockerfile', bytes: 200 },
    ],
  },
}
export const CountsOnly: Story = { args: { topics: [], stars: 0, watching: 0, forks: 0 } }

/** Long words and links wrap and topics flow onto more lines; nothing scrolls inside the block. */
export const LongContent: Story = {
  args: longAbout,
  decorators: [
    () => ({ template: '<div style="max-width: var(--pyn-side-width)"><story /></div>' }),
  ],
}
export const LongContentNarrow: Story = {
  args: longAbout,
  globals: { viewport: { value: 'mobile1' } },
}

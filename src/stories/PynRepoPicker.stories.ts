import { ref } from 'vue'
import type { Meta, StoryObj } from '@storybook/vue3'
import PynRepoPicker from '../components/PynRepoPicker.vue'
import { fewRepos, manyRepos } from './picker-data'

const meta: Meta<typeof PynRepoPicker> = {
  title: 'Account/PynRepoPicker',
  component: PynRepoPicker,
  args: { repos: fewRepos },
  render: (args) => ({
    components: { PynRepoPicker },
    setup: () => ({ args, chosen: ref<string[]>([]) }),
    template: `<div style="max-width: 32rem; min-height: 26rem"><PynRepoPicker v-bind="args" v-model="chosen" /></div>`,
  }),
}
export default meta
type Story = StoryObj<typeof PynRepoPicker>

const open = ({ canvasElement }: { canvasElement: HTMLElement }) =>
  (canvasElement.querySelector('button[aria-haspopup=listbox]') as HTMLElement | null)?.click()

/** No repository chosen, list closed. */
export const None: Story = {}
export const FewOpen: Story = { play: open }
/** Hundreds of repositories: the search narrows the list; a page that loads in parts sets `has-more` and answers `more`. */
export const Hundreds: Story = { args: { repos: manyRepos, hasMore: true }, play: open }
export const Loading: Story = { args: { repos: manyRepos.slice(0, 5), loading: true }, play: open }
export const NothingLoaded: Story = { args: { repos: [] }, play: open }

const pinned = (scheme: 'light' | 'dark'): Story => ({
  render: (args) => ({
    components: { PynRepoPicker },
    setup: () => ({ args, chosen: ref(['acme/game', 'alice/notes']) }),
    template: `<div style="color-scheme: ${scheme}; background: var(--pyn-bg); color: var(--pyn-text); padding: 1rem; max-width: 32rem; min-height: 26rem"><PynRepoPicker v-bind="args" v-model="chosen" /></div>`,
  }),
  play: open,
})
export const Light: Story = pinned('light')
export const Dark: Story = pinned('dark')
export const Phone: Story = { ...pinned('light'), globals: { viewport: { value: 'mobile1' } } }

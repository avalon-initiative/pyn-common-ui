import type { Meta, StoryObj } from '@storybook/vue3'
import { ref } from 'vue'
import PynFileEditor from '../components/PynFileEditor.vue'
import {
  editorCode,
  editorMarkdown,
  editorPolicy,
  editorPreview,
  mineLock,
  now,
  otherLock,
} from './file-editor-data'

const meta: Meta<typeof PynFileEditor> = {
  title: 'File/PynFileEditor',
  component: PynFileEditor,
  args: {
    owner: 'acme',
    name: 'castle-quest',
    path: 'Source/useCount.ts',
    branch: 'main',
    text: editorCode,
    mode: 'shared',
    me: 'jamie',
    now,
    branches: ['main', 'feature/levels'],
    dirty: true,
  },
  render: (args) => ({
    components: { PynFileEditor },
    setup: () => ({ args, text: ref(args.text), target: ref(args.target ?? 'direct') }),
    template: '<PynFileEditor v-bind="args" v-model:text="text" v-model:target="target" />',
  }),
}
export default meta
type Story = StoryObj<typeof PynFileEditor>

const exclusive = { path: 'Content/Maps/Arena.ini', mode: 'exclusive' as const }

export const Editing: Story = {}
export const Unchanged: Story = { args: { dirty: false } }
export const Markdown: Story = { args: { path: 'docs/levels.md', text: editorMarkdown } }
export const Policy: Story = {
  args: { path: '.pyn/pyn.toml', text: editorPolicy, policyPreview: editorPreview },
}
export const PolicyInvalid: Story = {
  args: {
    path: '.pyn/pyn.toml',
    text: editorPolicy,
    problem: { kind: 'invalid_rules', message: 'unknown mode "lockd"' },
    problems: [{ line: 3, message: 'unknown mode "lockd"' }],
  },
}
export const DirectBlocked: Story = {
  args: { directBlocked: 'main needs an approved pull request before it takes changes.' },
}
export const TakingLock: Story = { args: { ...exclusive, locking: true, dirty: false } }
export const OwnLock: Story = { args: { ...exclusive, lock: mineLock } }
export const HeldByOther: Story = { args: { ...exclusive, lock: otherLock, dirty: false } }
export const LockLost: Story = { args: { ...exclusive, lock: null } }
export const StaleBase: Story = { args: { problem: { kind: 'stale_base' } } }
export const CommitError: Story = {
  args: { problem: { kind: 'error', message: 'The server did not answer.' } },
}
export const Busy: Story = { args: { busy: true } }
export const ReadOnly: Story = {
  args: { readonlyReason: 'This repository is read-only.', dirty: false },
}
export const Loading: Story = { args: { loading: true, text: '', dirty: false } }
export const LoadError: Story = {
  args: { loadError: 'Could not load the file.', text: '', dirty: false },
}

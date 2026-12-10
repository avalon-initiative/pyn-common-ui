import type { PolicyPreview } from '../types/policy.types'
import { lock, now } from './landing-data'

export { now }

export const editorCode = `import { ref } from 'vue'

export function useCount(start = 0) {
  const count = ref(start)
  const increment = () => {
    count.value += 1
  }
  return { count, increment }
}
`

export const editorMarkdown = `# Level notes

- Spawn points sit in \`Content/Maps\`
- Lighting is baked **nightly**
`

export const editorPolicy = `[[rules]]
path = "**"
mode = "shared"

[[rules]]
path = "Content/**/*.umap"
mode = "exclusive"
`

export const editorPreview: PolicyPreview = {
  to_exclusive: ['Content/Maps/Arena.umap', 'Content/Maps/Castle.umap'],
  to_shared: ['docs/design.psd'],
  released_locks: [lock('docs/design.psd', 'wendy', 120)],
}

export const mineLock = lock('Content/Maps/Arena.ini', 'jamie', 420)
export const otherLock = lock('Content/Maps/Arena.ini', 'bob', 90)

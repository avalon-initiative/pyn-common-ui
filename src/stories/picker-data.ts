import type { RepoOption } from '../types/picker-list.types'

export const fewRepos: RepoOption[] = [
  { name: 'acme/game', visibility: 'private' },
  { name: 'acme/tools', visibility: 'private' },
  { name: 'acme/website', visibility: 'public' },
  { name: 'alice/notes', visibility: 'public', note: 'read only for you in alice/notes' },
]

const words = ['castle', 'dungeon', 'engine', 'forge', 'harbor', 'island', 'junction', 'keep']

export const manyRepos: RepoOption[] = Array.from({ length: 240 }, (_, i) => ({
  name: `${i % 3 === 0 ? 'acme' : i % 3 === 1 ? 'studio' : 'alice'}/${words[i % words.length]}-${i + 1}`,
  visibility: i % 4 === 0 ? 'public' : 'private',
  note: i % 17 === 0 ? 'read only for you' : undefined,
}))

import { readFileSync } from 'node:fs'
import { join } from 'node:path'

export const TODO_FILE = join(import.meta.dirname, 'texts-todo.txt')

/** Components not moved to `src/locales/en.json` yet; the list only shrinks. */
export function todoList() {
  return readFileSync(TODO_FILE, 'utf8')
    .split('\n')
    .filter((line) => line.trim() && !line.startsWith('#'))
}

const TEXT_ATTRIBUTES = [
  'label',
  'title',
  'placeholder',
  'alt',
  'aria-label',
  'aria-description',
  'aria-placeholder',
  'aria-roledescription',
  'aria-valuetext',
]

export const RAW_TEXT_RULE = ['error', { attributes: { '/.+/': TEXT_ATTRIBUTES } }]

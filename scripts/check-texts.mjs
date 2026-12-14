// Fails when a component on scripts/texts-todo.txt has no text left in its template (take it off the list).
// The other text rules (raw text, missing and unused keys) run in `npm run lint:js`.
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { ESLint } from 'eslint'
import { RAW_TEXT_RULE, todoList } from './texts-rule.mjs'

const RULE = '@intlify/vue-i18n/no-raw-text'

/** Problems with the list: files that no longer exist and files that are clean. */
export async function checkTexts(list = todoList(), options = {}) {
  const problems = []
  const present = list.filter((file) => {
    if (existsSync(join(options.cwd ?? '.', file))) return true
    problems.push(`${file} does not exist: remove it from scripts/texts-todo.txt`)
    return false
  })
  const eslint = new ESLint({
    overrideConfig: [{ files: present, rules: { [RULE]: RAW_TEXT_RULE } }],
    ...options,
  })
  for (const result of await eslint.lintFiles(present)) {
    if (!result.messages.some((m) => m.ruleId === RULE)) {
      const file = present.find((f) => result.filePath.endsWith(f))
      problems.push(
        `${file} has no text left in its template: remove it from scripts/texts-todo.txt`,
      )
    }
  }
  return problems
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const problems = await checkTexts()
  for (const p of problems) console.error(p)
  if (problems.length) process.exit(1)
}

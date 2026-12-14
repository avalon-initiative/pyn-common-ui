// The check for texts in templates, missing keys and unused keys, run on small throwaway projects.
import { ESLint } from 'eslint'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { checkTexts } from '../scripts/check-texts.mjs'

const root = mkdtempSync(join(tmpdir(), 'pyn-texts-'))
afterAll(() => rmSync(root, { recursive: true, force: true }))

const options = { cwd: root }
const put = (file: string, text: string) => {
  mkdirSync(dirname(join(root, file)), { recursive: true })
  writeFileSync(join(root, file), text)
}
const script = (body: string) =>
  `<script setup lang="ts">\nimport { useT } from '../state/i18n.state'\nconst { t } = useT()\n${body}\n</script>\n`
const rules = async (file: string) => {
  const [result] = await new ESLint(options).lintFiles([file])
  return result.messages.map((m) => m.ruleId)
}

put(
  'eslint.config.mjs',
  `export { default } from ${JSON.stringify(resolve('eslint.config.mjs'))}\n`,
)
put('src/locales/en.json', JSON.stringify({ page: { title: 'Title', unused: 'Never shown' } }))
put(
  'src/components/Clean.vue',
  `${script("const title = t('page.title')")}<template><h1>{{ title }}</h1></template>\n`,
)
put('src/components/Text.vue', `<template><h1>Hello</h1></template>\n`)
put(
  'src/components/Attr.vue',
  `<template><button aria-label="Close" title="Close"></button></template>\n`,
)
put(
  'src/components/Missing.vue',
  `${script("const x = t('page.nope')")}<template><p>{{ x }}</p></template>\n`,
)

describe('the text check', () => {
  it('passes a component whose texts come from messages', async () => {
    expect(await rules('src/components/Clean.vue')).toEqual([])
  })

  it('refuses text in a template and in a text attribute', async () => {
    expect(await rules('src/components/Text.vue')).toContain('@intlify/vue-i18n/no-raw-text')
    expect(
      (await rules('src/components/Attr.vue')).filter((r) => r?.endsWith('no-raw-text')),
    ).toHaveLength(2)
  })

  it('refuses a key that is not in the message file', async () => {
    expect(await rules('src/components/Missing.vue')).toContain('@intlify/vue-i18n/no-missing-keys')
  })

  it('refuses a key nothing uses', async () => {
    const [result] = await new ESLint(options).lintFiles(['src/locales/en.json'])
    const unused = result.messages.filter((m) => m.ruleId === '@intlify/vue-i18n/no-unused-keys')
    expect(unused.map((m) => m.message)).toEqual([expect.stringContaining('page.unused')])
  })

  it('wants a clean file taken off the list, and accepts one that still has text', async () => {
    const problems = await checkTexts(
      ['src/components/Clean.vue', 'src/components/Text.vue', 'src/gone.vue'],
      options,
    )
    expect(problems).toHaveLength(2)
    expect(problems.join('\n')).toContain('src/components/Clean.vue has no text left')
    expect(problems.join('\n')).toContain('src/gone.vue does not exist')
  })

  it('holds for the real list', async () => {
    expect(await checkTexts()).toEqual([])
  }, 60_000)
})

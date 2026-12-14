// The emitted types import `../locales/en.json`, which a consumer does not get: ship the keys as a declaration instead.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const shape = (value, indent) => {
  if (typeof value === 'string') return 'string'
  const pad = '  '.repeat(indent + 1)
  const rows = Object.entries(value).map(
    ([k, v]) => `${pad}${JSON.stringify(k)}: ${shape(v, indent + 1)}`,
  )
  return `{\n${rows.join('\n')}\n${'  '.repeat(indent)}}`
}

const en = JSON.parse(readFileSync('src/locales/en.json', 'utf8'))
mkdirSync('dist/types/locales', { recursive: true })
writeFileSync(
  'dist/types/locales/en.d.ts',
  `declare const en: ${shape(en, 0)}\nexport default en\n`,
)

const file = 'dist/types/types/i18n.types.d.ts'
const types = readFileSync(file, 'utf8')
if (!types.includes("'../locales/en.json'"))
  throw new Error(`${file} no longer imports the messages`)
writeFileSync(file, types.replace("'../locales/en.json'", "'../locales/en'"))

import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'

it('puts the message files together in a folder with a space in its path', () => {
  const base = mkdtempSync(join(tmpdir(), 'pyn locales '))
  try {
    mkdirSync(join(base, 'src/locales'), { recursive: true })
    cpSync('scripts/locales.mjs', join(base, 'scripts/locales.mjs'))
    cpSync('src/locales/en', join(base, 'src/locales/en'), { recursive: true })
    execFileSync(process.execPath, [join(base, 'scripts/locales.mjs')], { cwd: base })
    expect(existsSync(join(base, 'src/locales/en.json'))).toBe(true)
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

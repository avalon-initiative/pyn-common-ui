import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const dir = join(__dirname, '../src/styles')
const read = (file: string) => readFileSync(join(dir, file), 'utf8')

// The icon is placed against the mixin's padding, so an override moves the text away from it.
describe('error box alignment', () => {
  it('keeps the padding and alignment of every m.error box', () => {
    const bad = readdirSync(dir)
      .filter((f) => f.endsWith('.module.scss'))
      .flatMap((f) =>
        [...read(f).matchAll(/@include m\.(?:error|success);([^{}]*)/g)]
          .filter((m) => /\b(padding|text-align)[\w-]*:/.test(m[1]!))
          .map(() => f),
      )
    expect(bad).toEqual([])
  })

  it.each(['error', 'alert'])(
    'starts the %s text beside its icon in centred containers',
    (name) => {
      const body = read('_mixins.scss').split(`@mixin ${name} {`)[1]!.split('\n}')[0]
      expect(body).toContain('text-align: start;')
    },
  )
})

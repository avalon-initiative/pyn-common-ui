// @vitest-environment node
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

const families = {
  geist: 'Geist Variable',
  'geist-mono': 'Geist Mono Variable',
  'pixelify-sans': 'Pixelify Sans Variable',
}

const facesOf = (css: string) =>
  (css.match(/@font-face \{[^}]*\}/g) ?? []).map((block) => ({
    family: block.match(/font-family: '([^']+)'/)?.[1],
    file: block.match(/url\(\.\/(?:files|fonts)\/([^)]+)\)/)?.[1] ?? '',
    range: block.match(/unicode-range: ([^;]+);/)?.[1],
  }))

describe('bundled fonts', () => {
  let out = ''
  let shipped: ReturnType<typeof facesOf> = []

  beforeAll(() => {
    out = mkdtempSync(join(tmpdir(), 'pyn-fonts-'))
    execFileSync(process.execPath, ['scripts/build-fonts.mjs', out])
    shipped = facesOf(readFileSync(join(out, 'fonts.css'), 'utf8'))
  })
  afterAll(() => rmSync(out, { recursive: true, force: true }))

  it.each(Object.entries(families))(
    'ships each %s face with its file, range and licence',
    (pkg, family) => {
      const source = facesOf(
        readFileSync(`node_modules/@fontsource-variable/${pkg}/wght.css`, 'utf8'),
      ).filter((face) => /-(latin|extra)-wght-normal\.woff2$/.test(face.file))
      expect(source.map((face) => face.file)).toContain(`${pkg}-latin-wght-normal.woff2`)
      expect(shipped.filter((face) => face.family === family)).toEqual(
        expect.arrayContaining(source.map((face) => ({ ...face, family }))),
      )
      for (const face of source) {
        expect(face.range).toBeTruthy()
        expect(existsSync(join(out, 'fonts', face.file))).toBe(true)
      }
      expect(existsSync(join(out, 'fonts', `LICENSE-${pkg}.txt`))).toBe(true)
    },
  )
})

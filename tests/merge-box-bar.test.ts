import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const scss = readFileSync(join(__dirname, '../src/styles/PynMergeBox.module.scss'), 'utf8')
const bar = /^\.bar \{\n([\s\S]*?)\n\n {2}span \{/m.exec(scss)![1]!

describe('PynMergeBox progress bar', () => {
  it('draws the track as an outline, so an empty bar does not look filled', () => {
    expect(bar).toContain('background: var(--pyn-surface-raised);')
    expect(bar).toContain('border: 1px solid var(--pyn-border);')
  })
})

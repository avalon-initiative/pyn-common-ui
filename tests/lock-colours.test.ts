import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const css = (file: string) => readFileSync(`src/styles/${file}.module.scss`, 'utf8')
const rule = (scss: string, selector: string) =>
  new RegExp(`${selector.replace(/[.[\]']/g, '\\$&')} \\{[^}]*\\}`).exec(scss)?.[0] ?? ''

describe('lock colours', () => {
  it.each(['PynLockBadge', 'PynLockHolder'])(
    "%s shows your lock blue and another holder's purple, never one amber for both",
    (file) => {
      const scss = css(file)
      expect(rule(scss, '.mine')).toContain('--pyn-mine')
      expect(rule(scss, '.locked')).toContain('--pyn-lock-other')
      expect(rule(scss, '.locked')).not.toContain('--pyn-locked')
    },
  )

  it('the locks page marks the rows of others purple and yours blue', () => {
    const scss = css('PynLocksPage')
    expect(rule(scss, ".row[data-state='locked'] > td:first-child")).toContain('--pyn-lock-other')
    expect(rule(scss, ".row[data-state='mine'] > td:first-child")).toContain('--pyn-mine')
    expect(rule(scss, '.state.locked')).toContain('--pyn-lock-other')
  })

  it('the exclusive mode label keeps its own colour', () => {
    expect(rule(css('PynModeChip'), '.exclusive')).toContain('--pyn-locked')
  })

  it('declares the tokens once with a light and a dark value', () => {
    const tokens = readFileSync('src/styles/tokens.css', 'utf8')
    expect(tokens).toMatch(/--pyn-lock-other:/)
    expect(tokens).toMatch(/--pyn-lock-other-bg: light-dark\(/)
  })
})

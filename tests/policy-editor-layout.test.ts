// The gutter and code columns must stretch to the frame; jsdom cannot measure it, so check the CSS.
import { compile } from 'sass'
import { describe, expect, it } from 'vitest'

const { css } = compile('src/styles/PynPolicyEditor.module.scss')
const blocks = (selector: string) =>
  [...css.matchAll(/^\s*([^{}\n]+?) \{([^{}]*)\}/gm)]
    .filter((m) => m[1] === selector)
    .map((m) => m[2])
    .join('\n')

describe('policy editor layout', () => {
  it('stretches the frame columns', () => {
    expect(blocks('.frame')).toContain('display: flex')
    expect(blocks('.frame')).not.toMatch(/align-items|inline-flex/)
  })

  it('keeps the 20rem minimum on every pointer', () => {
    expect(blocks('.frame').match(/min-height: [^;]+/g)).toEqual(['min-height: 20rem'])
  })

  it('gives the gutter the same block padding as the text', () => {
    expect(blocks('.gutter')).toContain('padding: var(--pyn-space-2);')
  })
})

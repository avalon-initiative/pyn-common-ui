// A list's search and filters sit one shared token above the list.
import { readFileSync } from 'node:fs'
import { compile } from 'sass'
import { describe, expect, it } from 'vitest'

const css = (name: string) => compile(`src/styles/${name}.module.scss`).css
const rule = (name: string, selector: string) => {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(`(?:^|\\n)${escaped} \\{([^}]*)\\}`).exec(css(name))?.[1] ?? ''
}

describe('toolbar spacing', () => {
  it('defines the token', () => {
    expect(readFileSync('src/styles/tokens.css', 'utf8')).toContain(
      '--pyn-toolbar-gap: var(--pyn-space-4);',
    )
  })

  it.each(['PynPeopleSearch', 'PynListSearch'])('keeps %s off the list below it', (name) => {
    expect(rule(name, '.search')).toContain('margin-block-end: var(--pyn-toolbar-gap)')
  })

  it.each([
    ['PynFilterList', '.list'],
    ['PynHistory', '.page'],
    ['PynAudit', '.page'],
    ['PynWebhookDeliveries', '.page'],
  ])('uses the token as the %s gap', (name, selector) => {
    expect(rule(name, selector)).toContain('gap: var(--pyn-toolbar-gap)')
  })

  it('does not add to the gap of a view stack', () => {
    expect(rule('PynViewStack', ".stack > :global([role='search'])")).toContain(
      'margin-block-end: 0',
    )
  })

  it('does not widen the gap above the first branch group', () => {
    expect(rule('PynBranchesPage', ":global([role='search']) + .group")).toContain('margin-top: 0')
  })
})

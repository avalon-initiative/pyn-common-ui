// A path is shown whole: cut off it loses the file name, and jsdom cannot measure, so check the CSS.
import { mount } from '@vue/test-utils'
import { compile } from 'sass'
import { describe, expect, it } from 'vitest'
import { PynActivity, PynLockedFiles } from '../src'
import { busySummary } from '../src/stories/insights-data'

const rule = (file: string) => {
  const { css } = compile(`src/styles/${file}.module.scss`)
  return [...css.matchAll(/^\.path \{([^{}]*)\}/gm)].map((m) => m[1]).join('\n')
}
const path = `${'deeply/'.repeat(30)}Hero.uasset`

describe('long paths', () => {
  it.each(['PynActivity', 'PynLockedFiles'])('wraps instead of cutting in %s', (file) => {
    expect(rule(file)).toContain('overflow-wrap: anywhere')
    expect(rule(file)).not.toMatch(/line-clamp|overflow: hidden|ellipsis|nowrap/)
  })

  it('writes the whole path as text, without a hover-only copy', () => {
    const activity = mount(PynActivity, {
      props: { entries: [{ ...busySummary.activity[0]!, path }] },
    })
    const locks = mount(PynLockedFiles, {
      props: { owner: 'o', name: 'n', locks: [{ path, owner: 'ann' }] as never },
    })
    for (const w of [activity, locks]) {
      expect(w.text()).toContain(path)
      expect(w.find(`[title="${path}"]`).exists()).toBe(false)
    }
  })
})

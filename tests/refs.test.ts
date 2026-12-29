import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import PynCommitMessage from '../src/components/PynCommitMessage.vue'
import PynMarkdown from '../src/components/PynMarkdown.vue'
import { refHrefKey, splitRefs, type NumberRef } from '../src/state/refs.state'
import { activityDetail } from '../src/state/tree.state'

const href = (r: NumberRef) => `/${r.owner ?? 'here'}/${r.name ?? 'repo'}/${r.kind}/${r.number}`
const global = { provide: { [refHrefKey as symbol]: href } }
const links = (text: string) => splitRefs(text, href).flatMap((p) => (p.href ? [p.href] : []))

describe('number references', () => {
  it('links !N to pulls, #N to issues and keeps another repository', () => {
    expect(links('see !1, (#2) and acme/engine!3')).toEqual([
      '/here/repo/pull/1',
      '/here/repo/issue/2',
      '/acme/engine/pull/3',
    ])
  })

  it('leaves words, decimals and other punctuation alone', () => {
    expect(links('wow!1 é#2 a!=1 !!3 ##4 #0 !1.5 #12abc ![x]')).toEqual([])
  })

  it('reads the old merge subject as a pull request', () => {
    expect(links('Merge pull request #7 from a/b')).toEqual(['/here/repo/pull/7'])
  })

  it('stays text without a builder', () => {
    expect(splitRefs('!1', undefined)).toEqual([{ text: '!1' }])
  })

  it('links markdown text but not images, links or code', () => {
    const source = '!1 `!2` [#3](https://example.com) ![image](https://example.com/!4.png)\n\n#5'
    const w = mount(PynMarkdown, { props: { source, owner: 'a', name: 'b' }, global })
    expect(w.findAll('a').map((a) => a.attributes('href'))).toEqual([
      '/a/b/pull/1',
      'https://example.com',
      'https://example.com/!4.png',
      '/a/b/issue/5',
    ])
    expect(w.find('code').text()).toBe('!2')
  })

  it('links a commit message without a subject link', () => {
    const w = mount(PynCommitMessage, {
      props: { message: 'Merge pull request #4 from a/b\n\nFixes #2' },
      global,
    })
    expect(w.findAll('a').map((a) => a.attributes('href'))).toEqual([
      '/here/repo/pull/4',
      '/here/repo/issue/2',
    ])
  })

  it('writes pull activity details with !', () => {
    expect(activityDetail({ action: 'pull_opened', detail: '#3 Title' } as never)).toBe('!3 Title')
  })
})

it('leaves a repository named . or .. as text', () => {
  expect(splitRefs('acme/..#1 and acme/.!2', () => '/x').every((p) => !p.href)).toBe(true)
})

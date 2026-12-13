import { describe, expect, it } from 'vitest'
import { describeAgentAccess } from '../src'

const p = (resource: string, level: 'read' | 'write' | 'admin') => ({ resource, level })

describe('describeAgentAccess', () => {
  it('names custom grants that match a preset', () => {
    const read = [p('contents', 'read'), p('locks', 'read')]
    expect(describeAgentAccess({ access: 'custom', permissions: read })).toBe('Read only')
    expect(
      describeAgentAccess({ access: 'custom', permissions: [...read, p('metadata', 'read')] }),
    ).toBe('Read only')
    const write = [p('contents', 'write'), p('locks', 'write'), p('metadata', 'read')]
    expect(describeAgentAccess({ access: 'custom', permissions: write })).toBe('Read and write')
  })

  it('lists grants that match no preset', () => {
    expect(
      describeAgentAccess({
        access: 'custom',
        permissions: [p('contents', 'write'), p('locks', 'admin')],
      }),
    ).toBe('Custom: contents: write, locks: admin')
  })
})

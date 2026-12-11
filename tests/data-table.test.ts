import { mount } from '@vue/test-utils'
import { h } from 'vue'
import { describe, expect, it } from 'vitest'
import PynDataTable from '../src/components/PynDataTable.vue'

const columns = [
  { key: 'path', label: 'Path', primary: true },
  { key: 'owner', label: 'Owner' },
  { key: 'actions', label: 'Actions', hideLabel: true },
]
const rows = [{ path: 'a', owner: 'ann' }]

const make = (props: Record<string, unknown> = {}) =>
  mount(PynDataTable, {
    props: { columns, rows, label: 'Files', rowKey: (r: unknown) => String(r), ...props },
    slots: {
      'cell-path': ({ row }: { row: unknown }) => (row as (typeof rows)[number]).path,
      'cell-owner': ({ row }: { row: unknown }) => (row as (typeof rows)[number]).owner,
      detail: () => h('p', 'why'),
    },
  })

describe('PynDataTable', () => {
  it('keeps table roles and headers for screen readers', () => {
    const w = make()
    expect(w.get('table').attributes('aria-label')).toBe('Files')
    expect(w.findAll('[role=columnheader]').map((c) => c.text())).toEqual([
      'Path',
      'Owner',
      'Actions',
    ])
    expect(w.findAll('[role=cell]').map((c) => c.text())).toEqual(['a', 'ann', ''])
  })

  it('labels the stacked values, but not the title or the unlabelled column', () => {
    expect(
      make()
        .findAll('tbody td')
        .map((c) => c.attributes('data-label')),
    ).toEqual([undefined, 'Owner', undefined])
  })

  it('adds a full-width detail line to the rows that have one', () => {
    expect(make().find('tbody p').exists()).toBe(false)
    const w = make({ hasDetail: () => true })
    expect(w.get('tbody p').element.closest('td')?.getAttribute('colspan')).toBe('3')
  })
})

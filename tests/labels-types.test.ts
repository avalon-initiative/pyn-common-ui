import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { PynIssueForm, PynIssueList, PynIssueTypeChip, PynLabelList } from '../src'
import { issueLabels, issueList } from '../src/stories/issue-data'
import { chooseFilter } from './pick-helpers'

describe('issue types', () => {
  it('names the built-in types and keeps one it does not know', () => {
    const chip = (type: string) => mount(PynIssueTypeChip, { props: { type } }).text()
    expect(['epic', 'issue', 'task', 'bug', 'incident'].map(chip)).toEqual([
      'Epic',
      'Issue',
      'Task',
      'Bug',
      'incident',
    ])
  })

  it('never submits a type that is not offered', async () => {
    const w = mount(PynIssueForm, { props: { title: 'Moat', body: '', types: ['epic', 'bug'] } })
    expect(w.find('select').element.value).toBe('epic')
    await w.find('form').trigger('submit')
    expect(w.emitted('submit')).toEqual([[{ title: 'Moat', body: '', type: 'epic' }]])
  })

  it('filters the list by type only when types are given', async () => {
    const props = { issues: issueList, count: 5, counts: { open: 3, closed: 2 } }
    expect(mount(PynIssueList, { props }).find('[data-filter="type"]').exists()).toBe(false)
    const w = mount(PynIssueList, { props: { ...props, types: ['epic', 'bug'] } })
    await chooseFilter(w, 'type', 'Bug')
    await chooseFilter(w, 'type', 'All Types')
    expect(w.emitted('selectType')).toEqual([['bug'], [null]])
  })

  it('opens an issue with the chosen type, issue by default', async () => {
    const w = mount(PynIssueForm, { props: { title: 'Moat', body: '' } })
    await w.find('form').trigger('submit')
    await w.find('select').setValue('epic')
    await w.find('form').trigger('submit')
    await w.setProps({ types: [] })
    await w.find('form').trigger('submit')
    expect(w.emitted('submit')).toEqual([
      [{ title: 'Moat', body: '', type: 'issue' }],
      [{ title: 'Moat', body: '', type: 'epic' }],
      [{ title: 'Moat', body: '' }],
    ])
  })
})

describe('PynLabelList', () => {
  const props = { labels: issueLabels, canEdit: true }

  it('has no controls without permission', () => {
    const w = mount(PynLabelList, { props: { labels: issueLabels, editing: 1 } })
    expect(w.findAll('[data-label]')).toHaveLength(issueLabels.length)
    expect(w.findAll('button, form')).toHaveLength(0)
  })

  it('creates a label, keeping the form open until it is listed', async () => {
    const w = mount(PynLabelList, { props })
    await w.find('[data-new-label]').trigger('click')
    await w.find('form').trigger('submit')
    expect(w.emitted('create')).toBeUndefined()
    const [name, , color] = w.findAll('input')
    await name!.setValue(' chore ')
    await color!.setValue('ABC')
    await w.find('form').trigger('submit')
    expect(w.emitted('create')).toEqual([[{ name: 'chore', color: '#aabbcc', description: '' }]])
    await w.setProps({ saveError: 'Taken' })
    expect(w.find('form').text()).toContain('Taken')
    await w.setProps({ labels: [...issueLabels, { id: 9, name: 'chore', color: '#aabbcc' }] })
    expect(w.find('form').exists()).toBe(false)
  })

  it('updates a changed label and closes an unchanged one without a request', async () => {
    const w = mount(PynLabelList, { props })
    await w.find('[data-edit="1"]').trigger('click')
    await w.find('form').trigger('submit')
    expect(w.find('form').exists()).toBe(false)
    expect(w.emitted('update')).toBeUndefined()
    await w.find('[data-edit="1"]').trigger('click')
    await w.find('input').setValue('defect')
    await w.find('form').trigger('submit')
    expect(w.emitted('update')).toEqual([
      [{ id: 1, name: 'defect', color: '#d73a4a', description: 'Something does not work' }],
    ])
  })

  it.each(['d73a4a', '#ABC'])('saves an unchanged label coloured %s as a no-op', async (color) => {
    const labels = [{ id: 1, name: 'bug', color }]
    const w = mount(PynLabelList, { props: { labels, canEdit: true } })
    await w.find('[data-edit="1"]').trigger('click')
    await w.find('form').trigger('submit')
    expect(w.find('form').exists()).toBe(false)
    expect(w.emitted('update')).toBeUndefined()
  })

  it('keeps the create form when other labels arrive', async () => {
    const w = mount(PynLabelList, { props })
    await w.find('[data-new-label]').trigger('click')
    await w.find('input').setValue('chore')
    await w.find('form').trigger('submit')
    const other = { id: 8, name: 'other', color: '#000000' }
    await w.setProps({ labels: [...issueLabels, other] })
    expect(w.find('form').exists()).toBe(true)
  })

  it('does not show a failed delete under another label', async () => {
    const w = mount(PynLabelList, { props, global: { stubs: { transition: true } } })
    const press = (text: string) =>
      w
        .findAll('[role="dialog"] button')
        .find((b) => b.text() === text)!
        .trigger('click')
    await w.find('[data-delete="2"]').trigger('click')
    await press('Delete label')
    await w.setProps({ deleteError: 'Label is in use' })
    expect(w.find('[role="dialog"]').text()).toContain('Label is in use')
    await press('Cancel')
    await w.find('[data-delete="1"]').trigger('click')
    expect(w.find('[role="dialog"]').text()).not.toContain('Label is in use')
  })

  it('deletes only after a confirmation and closes it when the label is gone', async () => {
    const w = mount(PynLabelList, { props, global: { stubs: { transition: true } } })
    await w.find('[data-delete="2"]').trigger('click')
    expect(w.emitted('delete')).toBeUndefined()
    const confirm = () =>
      w.findAll('[role="dialog"] button').find((b) => b.text() === 'Delete label')
    await confirm()!.trigger('click')
    expect(w.emitted('delete')).toEqual([[2]])
    await w.setProps({ labels: issueLabels.filter((l) => l.id !== 2) })
    expect(w.find('[role="dialog"]').exists()).toBe(false)
  })
})

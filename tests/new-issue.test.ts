import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { defineComponent, h, ref } from 'vue'
import { composeIssueBody, PynIssueTemplateChooser, PynMarkdownEditor, PynNewIssue } from '../src'
import { formatEdit, type MarkdownFormat } from '../src/state/markdown-editor.state'
import { issueLabels, milestones } from '../src/stories/issue-data'
import { issueTemplates } from '../src/stories/issue-form-data'

const mounted: ReturnType<typeof mount>[] = []
const make = ((c: object, o: object) => {
  const w = mount(c as never, { attachTo: document.body, ...o })
  mounted.push(w)
  return w
}) as typeof mount
afterEach(() => mounted.splice(0).forEach((w) => w.unmount()))

const [bug, feature] = issueTemplates as [(typeof issueTemplates)[0], (typeof issueTemplates)[0]]

/** Applies a button to `text`, where `«` and `»` mark the selection. */
function format(kind: MarkdownFormat, marked: string): string {
  const start = marked.indexOf('«')
  const end = marked.indexOf('»') - 1
  const value = marked.replace('«', '').replace('»', '')
  const e = formatEdit(kind, value, start, end)
  const out = value.slice(0, e.from) + e.insert + value.slice(e.to)
  return `${out.slice(0, e.start)}«${out.slice(e.start, e.end)}»${out.slice(e.end)}`
}

describe('markdown toolbar edits', () => {
  it('wraps the selection and unwraps it again', () => {
    expect(format('bold', 'a «word » here')).toBe('a **«word»**  here')
    expect(format('bold', 'a **«word»** here')).toBe('a «word» here')
    expect(format('italic', '«»')).toBe('_«»_')
    expect(format('code', '«a\nb»')).toBe('```\n«a\nb»\n```')
  })

  it('prefixes every selected line and removes the prefix again', () => {
    expect(format('numbered', '«one\ntwo»')).toBe('«1. one\n2. two»')
    expect(format('task', '«- one\n- two»')).toBe('«- [ ] one\n- [ ] two»')
    expect(format('task', '«- [ ] one»')).toBe('«one»')
    expect(format('quote', 'x\nmid«»dle')).toBe('x\n> mid«»dle')
  })

  it('makes a link from text or from an address', () => {
    expect(format('link', 'see «docs»')).toBe('see [docs](«url»)')
    expect(format('link', '«https://a.test»')).toBe('[«»](https://a.test)')
  })
})

describe('PynMarkdownEditor', () => {
  it('formats the selection and previews the text', async () => {
    const w = make(PynMarkdownEditor, { props: { label: 'Body', modelValue: 'hi' } })
    const area = w.find('textarea').element as HTMLTextAreaElement
    area.setSelectionRange(0, 2)
    await w.find('[data-format=bold]').trigger('click')
    expect(w.emitted('update:modelValue')!.at(-1)).toEqual(['**hi**'])
    await w.find('[data-preview-tab]').trigger('click')
    expect(w.find('[data-preview] strong').text()).toBe('hi')
    expect(w.find('[data-write-tab]').attributes('aria-selected')).toBe('false')
  })

  it('refuses a toolbar edit that would pass maxlength', async () => {
    const props = { label: 'Body', modelValue: 'hello', maxlength: 8 }
    const w = make(PynMarkdownEditor, { props })
    const area = w.find('textarea').element as HTMLTextAreaElement
    area.setSelectionRange(0, 5)
    await w.find('[data-format=bold]').trigger('click')
    expect(w.emitted('update:modelValue')).toBeUndefined()
    expect(area.value).toBe('hello')
  })
})

describe('form body', () => {
  it('writes one section per field, in order, without fixed text', () => {
    expect(
      composeIssueBody(bug.fields!, {
        version: ' v1 ',
        what: '',
        os: 'Linux',
        areas: ['Web'],
      }),
    ).toBe(
      '### Version\n\nv1\n\n### What happened?\n\n_No response_\n\n' +
        '### Operating system\n\nLinux\n\n' +
        '### Affected areas\n\n- [ ] Command line\n- [X] Web\n- [ ] Server',
    )
  })
})

describe('PynNewIssue', () => {
  const props = { labels: issueLabels, milestones, canAssign: true, viewer: { user: 'sam' } }

  it('refuses a missing required field, then reports the composed issue', async () => {
    const w = make(PynNewIssue, { props: { ...props, template: bug } })
    expect((w.find('input').element as HTMLInputElement).value).toBe('[Bug] ')
    await w.find('form').trigger('submit')
    expect(w.emitted('submit')).toBeUndefined()
    expect(w.findAll('[role=alert]')).toHaveLength(2)
    await w.find('[data-field=version] input').setValue('v1')
    await w.find('[data-field=what] textarea').setValue('It broke')
    await w.find('[data-assign-yourself]').trigger('click')
    await w.find('[data-field=what] textarea').trigger('keydown', { key: 'Enter', ctrlKey: true })
    await flushPromises()
    expect(w.emitted('submit')).toHaveLength(1)
    expect(w.emitted('submit')![0]![0]).toMatchObject({
      title: '[Bug]',
      type: 'bug',
      labels: [1],
      assignees: ['sam'],
      createMore: false,
    })
  })

  it('swaps template defaults but keeps what was typed and picked', async () => {
    const w = make(PynNewIssue, { props: { ...props, template: bug, title: 'Mine' } })
    await w.setProps({ template: feature })
    await w.find('[data-field=problem] textarea').setValue('p')
    await w.find('form').trigger('submit')
    expect(w.emitted('submit')![0]![0]).toMatchObject({ title: 'Mine', labels: [2] })
  })

  it('keeps a restored draft of a controlled parent, also with a late template', async () => {
    const draft = { version: 'v1', what: 'It broke' }
    for (const first of [bug, null]) {
      const values = ref<object>({ ...draft })
      const template = ref(first)
      const parent = defineComponent(
        () => () =>
          h(PynNewIssue, {
            ...props,
            template: template.value,
            values: values.value as never,
            'onUpdate:values': (v: object) => (values.value = v),
          }),
      )
      make(parent, {})
      template.value = bug
      await flushPromises()
      expect(values.value).toMatchObject(draft)
    }
  })

  it('keeps the answers of each template across switches', async () => {
    const w = make(PynNewIssue, { props: { ...props, template: bug } })
    await w.find('[data-field=version] input').setValue('v1')
    await w.setProps({ template: feature })
    await w.find('[data-field=problem] textarea').setValue('p')
    await w.setProps({ template: null })
    await w.setProps({ template: bug })
    expect((w.find('[data-field=version] input').element as HTMLInputElement).value).toBe('v1')
    await w.setProps({ template: feature })
    expect((w.find('[data-field=problem] textarea').element as HTMLTextAreaElement).value).toBe('p')
  })

  it('goes back to Write to focus a missing textarea', async () => {
    const w = make(PynNewIssue, { props: { ...props, template: bug } })
    await w.find('[data-field=version] input').setValue('v1')
    await w.find('[data-field=what] [data-preview-tab]').trigger('click')
    await w.find('form').trigger('submit')
    await flushPromises()
    expect(document.activeElement).toBe(w.find('[data-field=what] textarea').element)
  })

  it('clears the text on reset and cancels', async () => {
    const w = make(PynNewIssue, { props })
    await w.find('input').setValue('A title')
    await w.find('textarea').setValue('A body')
    await (w.vm as unknown as { reset: () => Promise<void> }).reset()
    expect((w.find('textarea').element as HTMLTextAreaElement).value).toBe('')
    expect((w.find('input').element as HTMLInputElement).value).toBe('')
    await w.find('[data-cancel]').trigger('click')
    expect(w.emitted('cancel')).toHaveLength(1)
  })
})

describe('PynIssueTemplateChooser', () => {
  it('reports the template chosen, or none for a blank issue', async () => {
    const w = make(PynIssueTemplateChooser, { props: { open: true, templates: issueTemplates } })
    const dialog = w.element.parentElement!
    ;(dialog.querySelector('[data-template=feature]') as HTMLElement).click()
    ;(dialog.querySelector('[data-blank]') as HTMLElement).click()
    expect(w.emitted('choose')).toEqual([[feature], [null]])
  })
})

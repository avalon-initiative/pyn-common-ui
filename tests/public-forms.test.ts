// Generic form fields, form layout, section, card grid and mode text for public pages.
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { h } from 'vue'
import {
  PynButton,
  PynCardGrid,
  PynForm,
  PynHero,
  PynModeText,
  PynSection,
  PynSelect,
  PynTextArea,
  PynTextField,
} from '../src'
import { topics } from '../src/stories/public-page-data'

describe('required marks', () => {
  it('adds a hidden-from-AT star and the native required to every field', () => {
    for (const w of [
      mount(PynTextField, { props: { label: 'Email', type: 'email', required: true } }),
      mount(PynTextArea, { props: { label: 'Message', required: true } }),
      mount(PynSelect, { props: { label: 'Topic', options: topics, required: true } }),
    ]) {
      const star = w.find('label [aria-hidden="true"]')
      expect(star.text()).toBe('*')
      expect(w.find('input, textarea, select').attributes('required')).toBeDefined()
    }
    expect(
      mount(PynTextField, { props: { label: 'A' } })
        .find('[aria-hidden]')
        .exists(),
    ).toBe(false)
  })

  it('renders email and tel inputs', () => {
    for (const type of ['email', 'tel'] as const) {
      const w = mount(PynTextField, { props: { label: 'A', type } })
      expect(w.find('input').attributes('type')).toBe(type)
    }
  })
})

describe('PynSelect', () => {
  it('labels the select, lists options and binds the value', async () => {
    const w = mount(PynSelect, {
      props: { label: 'Topic', options: [...topics, { value: 'x', label: 'X', disabled: true }] },
    })
    const select = w.find('select')
    expect(w.find(`label[for="${select.attributes('id')}"]`).text()).toBe('Topic')
    expect(w.findAll('option').map((o) => o.text())).toEqual([
      'General question',
      'Feedback',
      'Something else',
      'X',
    ])
    expect(w.findAll('option')[3].attributes('disabled')).toBeDefined()
    await select.setValue('feedback')
    expect(w.emitted('update:modelValue')!.at(-1)).toEqual(['feedback'])
  })

  it('shows an unselectable placeholder while empty', () => {
    const w = mount(PynSelect, {
      props: { label: 'Topic', options: topics, placeholder: 'Choose', modelValue: '' },
    })
    const first = w.find('option')
    expect(first.text()).toBe('Choose')
    expect(first.attributes('value')).toBe('')
    expect(first.attributes('disabled')).toBeDefined()
  })

  it('describes the select with its error and help', () => {
    const w = mount(PynSelect, {
      props: { label: 'Topic', options: topics, id: 't', help: 'Pick one.', error: 'Required.' },
    })
    const select = w.find('select')
    expect(select.attributes('aria-invalid')).toBe('true')
    expect(select.attributes('aria-describedby')).toBe('t-error t-help')
    expect(w.find('#t-error').attributes('role')).toBe('alert')
    expect(w.find('#t-help').text()).toBe('Pick one.')
  })
})

describe('PynButton type', () => {
  it('defaults to a plain button and can submit', () => {
    expect(mount(PynButton, { props: { label: 'a' } }).attributes('type')).toBe('button')
    expect(mount(PynButton, { props: { label: 'a', type: 'submit' } }).attributes('type')).toBe(
      'submit',
    )
  })
})

describe('PynForm', () => {
  it('stacks the fields and emits submit from the submit row', async () => {
    const w = mount(PynForm, {
      props: { submitLabel: 'Send', note: 'A note.' },
      slots: { default: '<input aria-label="a" />' },
    })
    const submit = w.find('button[type=submit]')
    expect(submit.text()).toBe('Send')
    expect(w.text()).toContain('A note.')
    await w.find('form').trigger('submit')
    expect(w.emitted('submit')).toHaveLength(1)
  })

  it('shows a form-level error and disables submit while busy', () => {
    const w = mount(PynForm, { props: { submitLabel: 'Send', busy: true, error: 'Failed.' } })
    expect(w.find('form').attributes('aria-busy')).toBe('true')
    expect(w.find('button[type=submit]').attributes('disabled')).toBeDefined()
    expect(w.find('[role=alert]').text()).toBe('Failed.')
  })

  it('leaves the submit row out without a label, actions or note', () => {
    const bare = mount(PynForm)
    expect(bare.find('button').exists()).toBe(false)
    expect(bare.findAll('form > div')).toHaveLength(1)
    const custom = mount(PynForm, {
      slots: { actions: '<button type="submit">Save</button>' },
    })
    expect(custom.find('button').text()).toBe('Save')
  })
})

describe('PynSection', () => {
  it('labels the section by its heading at the chosen level', () => {
    const w = mount(PynSection, {
      props: { heading: 'Heading', headingLevel: 3, eyebrow: 'Eyebrow', lede: 'Lede.' },
      slots: { default: '<p>Body</p>', actions: '<a href="#">Go</a>' },
    })
    const h = w.find('h3')
    expect(h.text()).toBe('Heading')
    expect(w.find('section').attributes('aria-labelledby')).toBe(h.attributes('id'))
    expect(w.text()).toContain('Eyebrow')
    expect(w.text()).toContain('Body')
    expect(w.find('a').text()).toBe('Go')
  })

  it('takes a rich heading and renders no heading or label without one', () => {
    const rich = mount(PynSection, { slots: { heading: '<em>Rich</em>' } })
    expect(rich.find('h2 em').text()).toBe('Rich')
    const bare = mount(PynSection, { slots: { default: '<p>Body</p>' } })
    expect(bare.find('h2').exists()).toBe(false)
    expect(bare.find('section').attributes('aria-labelledby')).toBeUndefined()
  })
})

describe('PynCardGrid', () => {
  it('defaults to three columns and renders as a list on request', () => {
    expect(mount(PynCardGrid).attributes('data-columns')).toBe('3')
    const list = mount(PynCardGrid, {
      props: { columns: 2, as: 'ul' },
      slots: { default: '<li>a</li><li>b</li>' },
    })
    expect(list.element.tagName).toBe('UL')
    expect(list.attributes('data-columns')).toBe('2')
    expect(list.findAll('li')).toHaveLength(2)
  })
})

describe('PynModeText', () => {
  it('colours hero heading words by mode', () => {
    const w = mount(PynHero, {
      slots: {
        heading: () => [
          h(PynModeText, { mode: 'shared' }, () => 'Merge'),
          ' and ',
          h(PynModeText, { mode: 'exclusive' }, () => 'Lock'),
        ],
      },
    })
    const h1 = w.find('h1')
    expect(h1.text()).toBe('Merge and Lock')
    expect(h1.find('[data-mode=shared]').text()).toBe('Merge')
    expect(h1.find('[data-mode=exclusive]').text()).toBe('Lock')
  })
})

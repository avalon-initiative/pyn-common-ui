import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { h } from 'vue'
import PynDateField from '../src/components/PynDateField.vue'
import PynDialog from '../src/components/PynDialog.vue'
import PynSprintEndDialog from '../src/components/PynSprintEndDialog.vue'
import { setPynLocale } from '../src/state/locale.state'
import { sprintNow, sprints } from '../src/stories/board-data'
import { addMonths, monthWeeks, parseDay } from '../src/utils/calendar'

const wrappers: { unmount: () => void }[] = []
afterEach(() => {
  wrappers.splice(0).forEach((w) => w.unmount())
  setPynLocale('en')
})

const field = (props = {}) => {
  const w = mount(PynDateField, {
    attachTo: document.body,
    props: { label: 'Due date', modelValue: '2027-01-31', now: new Date(2027, 0, 2), ...props },
  })
  wrappers.push(w)
  return w
}
const opener = 'button[aria-haspopup="dialog"]'
const open = async (w: ReturnType<typeof field>) => {
  await w.find(opener).trigger('click')
  await flushPromises()
}
const focused = () => (document.activeElement as HTMLElement).dataset.day
const key = async (name: string, shiftKey = false) => {
  document.activeElement!.dispatchEvent(
    new KeyboardEvent('keydown', { key: name, shiftKey, bubbles: true, cancelable: true }),
  )
  await flushPromises()
}

describe('calendar days', () => {
  it('accepts only real dates', () => {
    expect(parseDay('2028-02-29')).toBe('2028-02-29')
    expect(parseDay(' 2027/3/7 ')).toBe('2027-03-07')
    for (const bad of ['2027-02-29', '2027-13-01', '2027-1', '07.03.2027', '2027-01/02'])
      expect(parseDay(bad)).toBe('')
  })

  it('keeps month steps inside the shorter month and fills whole weeks', () => {
    expect(addMonths('2027-01-31', 1)).toBe('2027-02-28')
    expect(addMonths('2027-01-15', -1)).toBe('2026-12-15')
    const weeks = monthWeeks('2027-01-15', 1)
    expect(weeks.every((w) => w.length === 7)).toBe(true)
    expect(weeks[0]).toEqual(['', '', '', '', '2027-01-01', '2027-01-02', '2027-01-03'])
  })
})

describe('PynDateField', () => {
  it('emits typed dates as YYYY-MM-DD, and empty for anything else', async () => {
    const w = field({ modelValue: '' })
    const input = w.find('input')
    await input.setValue('2027-3-7')
    expect(w.emitted('update:modelValue')!.at(-1)).toEqual(['2027-03-07'])
    await input.trigger('blur')
    expect(input.element.value).toBe('2027-03-07')
    await input.setValue('next week')
    expect(w.emitted('update:modelValue')!.at(-1)).toEqual([''])
    await input.trigger('blur')
    expect(input.element.value).toBe('next week')
    expect(w.find('[role="alert"]').text()).toContain('YYYY-MM-DD')
  })

  it('says why when Enter is pressed on text that is not a date', async () => {
    const input = field({ modelValue: '' }).find('input')
    await input.setValue('2026-13-01')
    expect(input.attributes('aria-invalid')).toBeUndefined()
    await input.trigger('keydown', { key: 'Enter' })
    expect(input.attributes('aria-invalid')).toBe('true')
    expect(input.element.parentElement!.parentElement!.textContent).toContain('Enter a date as')
  })

  it('keeps Tab and Shift+Tab inside the calendar', async () => {
    const w = field({ modelValue: '2027-01-15' })
    await open(w)
    await key('Tab')
    expect(document.activeElement).toBe(w.find('[data-previous]').element)
    await key('Tab', true)
    expect(focused()).toBe('2027-01-15')
  })

  it('takes no focus away on a press in the calendar or on its button', async () => {
    const w = field()
    await open(w)
    for (const target of [opener, 'h2', 'th', 'td', '[role="dialog"]', '[data-day="2027-01-05"]']) {
      const press = new MouseEvent('mousedown', { bubbles: true, cancelable: true })
      w.find(target).element.dispatchEvent(press)
      expect(press.defaultPrevented, target).toBe(true)
    }
  })

  it('says when the date is outside min and max', () => {
    const w = field({ min: '2027-02-01' })
    expect(w.find('input').attributes('aria-invalid')).toBe('true')
    expect(w.find('[role="alert"]').text()).toContain('Feb 01 2027')
  })

  it('moves through the grid with the keyboard and picks with a click', async () => {
    const w = field()
    await open(w)
    expect(focused()).toBe('2027-01-31')
    await key('PageDown')
    expect(focused()).toBe('2027-02-28')
    await key('ArrowRight')
    expect(focused()).toBe('2027-03-01')
    await key('ArrowUp')
    expect(focused()).toBe('2027-02-22')
    await key('End')
    expect(focused()).toBe('2027-02-27')
    await key('Home')
    expect(focused()).toBe('2027-02-21')
    await key('PageUp', true)
    expect(focused()).toBe('2026-02-21')
    ;(document.activeElement as HTMLElement).click()
    await flushPromises()
    expect(w.emitted('update:modelValue')!.at(-1)).toEqual(['2026-02-21'])
    expect(document.activeElement).toBe(w.find(opener).element)
    expect(w.find('[role="grid"]').exists()).toBe(false)
  })

  it('stays within min and max', async () => {
    const w = field({ modelValue: '2027-01-10', min: '2027-01-09', max: '2027-01-12' })
    await open(w)
    await key('PageDown')
    expect(focused()).toBe('2027-01-12')
    await key('ArrowUp')
    expect(focused()).toBe('2027-01-09')
    await w.find('[data-day="2027-01-20"]').trigger('click')
    expect(w.emitted('update:modelValue')).toBeUndefined()
    expect(w.find('[data-next]').attributes('aria-disabled')).toBe('true')
  })

  it("names months and weekdays and starts the week as the language's calendar does", async () => {
    const english = field()
    await open(english)
    expect(english.find('th').text()).toBe('Sun')
    expect(english.find('h2').text()).toBe('January 2027')
    setPynLocale('es')
    await flushPromises()
    expect(english.find('th').attributes('abbr')).toBe('lunes')
    expect(english.find('h2').text()).toContain('enero')
  })

  it('closes only itself on Escape inside a dialog', async () => {
    const w = mount(PynDialog, {
      attachTo: document.body,
      props: { open: true, title: 'Dates' },
      slots: { default: () => h(PynDateField, { label: 'Due date' }) },
    })
    wrappers.push(w)
    await w.find(opener).trigger('click')
    await flushPromises()
    await key('Escape')
    expect(w.find('[role="grid"]').exists()).toBe(false)
    expect(w.emitted('close')).toBeUndefined()
    await key('Escape')
    expect(w.emitted('close')).toHaveLength(1)
  })
})

describe('completing into a new sprint', () => {
  const end = (props = {}) => {
    const w = mount(PynSprintEndDialog, {
      attachTo: document.body,
      props: {
        open: true,
        kind: 'complete' as const,
        sprint: sprints[1],
        sprints,
        now: sprintNow,
        ...props,
      },
    })
    wrappers.push(w)
    return w
  }
  const values = (w: ReturnType<typeof end>) => w.findAll('input').map((i) => i.element.value)

  it('is offered only when enabled, and not for deleting', () => {
    const offered = (props = {}) => end(props).find('option[value="new"]').exists()
    expect(offered()).toBe(false)
    expect(offered({ allowNew: true, kind: 'delete' })).toBe(false)
    expect(offered({ allowNew: true })).toBe(true)
  })

  it('suggests dates after every sprint and emits the new one in place of a number', async () => {
    const w = end({ allowNew: true })
    await w.find('select').setValue('new')
    const [title, startsOn, endsOn] = values(w)
    const last = sprints
      .map((s) => s.endsOn)
      .sort()
      .at(-1)!
    expect(startsOn > last).toBe(true)
    expect(Date.parse(endsOn) - Date.parse(startsOn)).toBe(
      Date.parse(sprints[1].endsOn) - Date.parse(sprints[1].startsOn),
    )
    const confirm = () =>
      [...document.querySelectorAll('button')]
        .find((b) => b.textContent?.trim() === 'Complete Sprint')!
        .click()
    await w.find('input').setValue('')
    confirm()
    await flushPromises()
    expect(w.emitted('confirm')).toBeUndefined()
    await w.find('input').setValue(title)
    confirm()
    await flushPromises()
    const moveTo = { new: { title, startsOn, endsOn } }
    expect(w.emitted('confirm')).toEqual([[{ number: sprints[1].number, moveTo }]])

    // Once created, a retry moves into it instead of asking for another.
    await w.setProps({
      sprints: [
        ...sprints,
        { number: 9, title, startsOn, endsOn, state: 'planned', issues: { open: 0, closed: 0 } },
      ],
    })
    expect(w.find('select').element.value).toBe('9')
  })
})

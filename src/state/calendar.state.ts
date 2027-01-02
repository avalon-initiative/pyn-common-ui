import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import type { Ref } from 'vue'
import { trapTarget } from './drawer.state'
import { localDay } from './sprint.state'
import {
  addDays,
  addMonths,
  dayDate,
  monthName,
  monthWeeks,
  parseDay,
  weekdayNames,
  weekStart,
} from '../utils/calendar'

const EDGE = 8

/** The popover of a date field: which day has focus, the keys of the grid and where the panel sits. */
export function useCalendar(
  value: Ref<string>,
  range: { min?: string; max?: string; now?: Date; disabled?: boolean },
  pick: (day: string) => void,
  locale: Ref<string>,
) {
  const root = ref<HTMLElement | null>(null)
  const trigger = ref<HTMLButtonElement | null>(null)
  const panel = ref<HTMLElement | null>(null)
  const open = ref(false)
  const at = ref({ top: '0px', left: '0px' })
  const focused = ref('')
  const today = computed(() => localDay(range.now ?? new Date()))
  const first = computed(() => weekStart(locale.value))
  const weeks = computed(() => (focused.value ? monthWeeks(focused.value, first.value) : []))
  const weekdays = computed(() => weekdayNames(locale.value, first.value))
  const month = computed(() => (focused.value ? monthName(focused.value, locale.value) : ''))
  const allowed = (day: string) =>
    (!range.min || day >= range.min) && (!range.max || day <= range.max)
  const clamp = (day: string) => {
    if (range.min && day < range.min) return range.min
    return range.max && day > range.max ? range.max : day
  }
  const canStep = (months: number) => {
    const to = addMonths(focused.value, months).slice(0, 7)
    return months < 0
      ? !range.min || to >= range.min.slice(0, 7)
      : !range.max || to <= range.max.slice(0, 7)
  }

  const dayButton = () =>
    panel.value?.querySelector<HTMLElement>(`[data-day="${focused.value}"]`) ?? null

  function place() {
    const box = root.value?.querySelector('input')?.getBoundingClientRect()
    const size = panel.value?.getBoundingClientRect()
    if (!box || !size) return
    const below = box.bottom + 4
    const top = below + size.height > window.innerHeight - EDGE ? box.top - 4 - size.height : below
    const left = Math.min(box.left, window.innerWidth - size.width - EDGE)
    at.value = { top: `${Math.max(EDGE, top)}px`, left: `${Math.max(EDGE, left)}px` }
  }
  const away = (e: Event) => {
    if (root.value && !e.composedPath().includes(root.value)) open.value = false
  }
  const stop = () => {
    document.removeEventListener('click', away, true)
    window.removeEventListener('resize', place)
    window.removeEventListener('scroll', place, true)
  }
  onBeforeUnmount(stop)
  watch(open, (now) => {
    if (!now) return stop()
    document.addEventListener('click', away, true)
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
  })

  async function show() {
    if (range.disabled) return
    focused.value = clamp(parseDay(value.value) || today.value)
    open.value = true
    await nextTick()
    place()
    dayButton()?.focus()
  }
  function close(refocus = true) {
    open.value = false
    if (refocus) trigger.value?.focus()
  }
  function step(months: number) {
    if (canStep(months)) focused.value = clamp(addMonths(focused.value, months))
  }
  function choose(day: string) {
    if (!allowed(day)) return
    pick(day)
    close()
  }
  async function onGridKey(e: KeyboardEvent) {
    const day = focused.value
    const column = (dayDate(day).getUTCDay() - first.value + 7) % 7
    const months = e.shiftKey ? 12 : 1
    const moves: Record<string, () => string> = {
      ArrowLeft: () => addDays(day, -1),
      ArrowRight: () => addDays(day, 1),
      ArrowUp: () => addDays(day, -7),
      ArrowDown: () => addDays(day, 7),
      Home: () => addDays(day, -column),
      End: () => addDays(day, 6 - column),
      PageUp: () => addMonths(day, -months),
      PageDown: () => addMonths(day, months),
    }
    const move = moves[e.key]
    if (!move) return
    e.preventDefault()
    focused.value = clamp(move())
    await nextTick()
    dayButton()?.focus()
  }
  // Escape and Tab stay in the calendar, so a dialog around the field keeps both.
  function onKeydown(e: KeyboardEvent) {
    if (!open.value) return
    if (e.key === 'Escape') {
      e.preventDefault()
      e.stopPropagation()
      close()
    } else if (e.key === 'Tab' && panel.value?.contains(e.target as Node)) {
      e.stopPropagation()
      const next = trapTarget(panel.value, e.target as Element, e.shiftKey)
      if (next) {
        e.preventDefault()
        next.focus()
      }
    }
  }
  function onFocusout(e: FocusEvent) {
    const next = e.relatedTarget as Node | null
    if (open.value && next && !root.value?.contains(next)) close(false)
  }

  return {
    root,
    trigger,
    panel,
    open,
    at,
    focused,
    weeks,
    weekdays,
    month,
    today,
    allowed,
    canStep,
    show,
    close,
    step,
    choose,
    onKeydown,
    onGridKey,
    onFocusout,
  }
}

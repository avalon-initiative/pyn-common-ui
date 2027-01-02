<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import PynIcon from './PynIcon.vue'
import styles from '../styles/PynDateField.module.scss'
import { useT } from '../state/i18n.state'
import { useCalendar } from '../state/calendar.state'
import { fieldDescribedBy } from '../state/text-field.state'
import { fullDay, parseDay } from '../utils/calendar'
import { formatDate } from '../utils/datetime'
import type { DateFieldProps } from '../types/date-field.types'

const props = defineProps<DateFieldProps>()
/** `YYYY-MM-DD`, or empty; the value of a native date input. */
const value = defineModel<string>({ default: '' })
const { t, locale } = useT()

const auto = useId()
const id = computed(() => props.id ?? auto)
const input = ref<HTMLInputElement | null>(null)
const text = ref(value.value)
const left = ref(false)
watch(value, (next) => {
  if (next !== parseDay(text.value)) text.value = next
})
/** Text that is not a date; the value is empty meanwhile. */
const invalid = computed(() => !!text.value.trim() && !parseDay(text.value))
const day = (iso: string) => formatDate(`${iso}T12:00:00Z`, 'UTC')
const problem = computed(() => {
  if (props.error) return props.error
  if (invalid.value) return left.value ? t('dateField.invalid') : undefined
  if (!value.value) return undefined
  if (props.min && value.value < props.min) return t('dateField.early', { date: day(props.min) })
  if (props.max && value.value > props.max) return t('dateField.late', { date: day(props.max) })
  return undefined
})
const describedBy = computed(() =>
  [
    `${id.value}-format`,
    fieldDescribedBy(id.value, { help: props.help, error: problem.value }),
  ].join(' '),
)

function type(e: Event) {
  left.value = false
  text.value = (e.target as HTMLInputElement).value
  value.value = parseDay(text.value)
}
function leaveInput() {
  left.value = true
  text.value = parseDay(text.value) || text.value
}

const {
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
} = useCalendar(
  value,
  props,
  (next) => {
    left.value = false
    text.value = next
    value.value = next
  },
  locale,
)

defineExpose({ focus: () => input.value?.focus(), invalid })
</script>

<template>
  <!-- eslint-disable-next-line vuejs-accessibility/no-static-element-interactions -- delegated Escape and focus handling for the popover -->
  <div ref="root" :class="styles.field" @keydown="onKeydown" @focusout="onFocusout">
    <label :for="id" :class="[styles.label, hideLabel && styles.hidden]"
      >{{ label }}<span v-if="required" :class="styles.required" aria-hidden="true"> *</span
      ><span v-if="optional" :class="styles.optional"> {{ t('dateField.optional') }}</span></label
    >
    <div :class="styles.control">
      <input
        :id="id"
        ref="input"
        type="text"
        :class="styles.input"
        :value="text"
        :name="name"
        :placeholder="t('dateField.placeholder')"
        :autocomplete="autocomplete ?? 'off'"
        :disabled="disabled"
        :required="required"
        :aria-invalid="!!problem || undefined"
        :aria-describedby="describedBy"
        @input="type"
        @blur="leaveInput"
        @keydown.alt.down.prevent="show"
        @keydown.enter="left = true"
      />
      <button
        ref="trigger"
        type="button"
        :class="styles.trigger"
        :aria-label="t('dateField.open', { label })"
        aria-haspopup="dialog"
        :aria-expanded="open"
        :disabled="disabled"
        @mousedown.prevent
        @click="open ? close() : show()"
      >
        <PynIcon name="calendar" />
      </button>
    </div>
    <span :id="`${id}-format`" :class="styles.hidden">{{ t('dateField.format') }}</span>
    <div v-if="help || problem" :class="styles.notes">
      <p v-if="problem" :id="`${id}-error`" :class="styles.error" role="alert">{{ problem }}</p>
      <p v-if="help" :id="`${id}-help`" :class="styles.help">{{ help }}</p>
    </div>
    <!-- A press that moves no focus keeps a dialog around the field from taking it. -->
    <div
      v-if="open"
      ref="panel"
      :class="styles.panel"
      :style="at"
      role="dialog"
      :aria-label="t('dateField.calendar')"
      @mousedown.prevent
    >
      <div :class="styles.head">
        <button
          type="button"
          :class="styles.nav"
          :aria-label="t('dateField.previousMonth')"
          :aria-disabled="!canStep(-1) || undefined"
          data-previous
          @click="step(-1)"
        >
          <PynIcon name="chevron-left" />
        </button>
        <h2 :id="`${id}-month`" :class="styles.month" aria-live="polite">{{ month }}</h2>
        <button
          type="button"
          :class="styles.nav"
          :aria-label="t('dateField.nextMonth')"
          :aria-disabled="!canStep(1) || undefined"
          data-next
          @click="step(1)"
        >
          <PynIcon name="chevron-right" />
        </button>
      </div>
      <!-- eslint-disable-next-line vuejs-accessibility/interactive-supports-focus -- arrow keys move focus among the days, which hold focus -->
      <table :class="styles.grid" role="grid" :aria-labelledby="`${id}-month`" @keydown="onGridKey">
        <thead>
          <tr>
            <th v-for="d in weekdays" :key="d.long" scope="col" :abbr="d.long">{{ d.short }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(week, w) in weeks" :key="w">
            <td v-for="(iso, i) in week" :key="i" :aria-selected="iso ? iso === value : undefined">
              <button
                v-if="iso"
                type="button"
                :class="styles.day"
                :data-day="iso"
                :tabindex="iso === focused ? 0 : -1"
                :aria-label="fullDay(iso, locale)"
                :aria-current="iso === today ? 'date' : undefined"
                :aria-disabled="!allowed(iso) || undefined"
                @click="choose(iso)"
              >
                {{ Number(iso.slice(8)) }}
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

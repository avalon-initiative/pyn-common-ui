<script setup lang="ts">
import { computed, nextTick, ref, useId, watch } from 'vue'
import PynIcon from './PynIcon.vue'
import styles from '../styles/PynFilterBar.module.scss'
import {
  applyFilterSuggestion,
  awaitsValue,
  filterContext,
  filterSegments,
  filterSuggestions,
} from '../state/filter-bar.state'
import { useT } from '../state/i18n.state'
import { labelHex } from '../state/issue.state'
import type { FilterKey, FilterSuggestion, FilterValue } from '../types/filter-bar.types'

const props = defineProps<{
  modelValue: string
  keys: FilterKey[]
  /** Values by key; a key left out is asked for with `requestValues`. */
  values?: Record<string, FilterValue[]>
  /** Matching items; no number is shown without it. */
  count?: number
}>()
const emit = defineEmits<{
  'update:modelValue': [query: string]
  requestValues: [key: string]
}>()
const { t, n } = useT()

const id = useId()
const input = ref<HTMLInputElement>()
const typing = ref(false)
const caret = ref(0)
const active = ref(0)
const scroll = ref(0)
const arrowed = ref(false)
let sent: string | undefined

const segments = computed(() => filterSegments(props.modelValue, props.keys))
const suggestions = computed(() =>
  typing.value
    ? filterSuggestions(props.modelValue, caret.value, props.keys, props.values ?? {})
    : [],
)
const open = computed(() => suggestions.value.length > 0)
const current = computed(() => Math.min(active.value, suggestions.value.length - 1))
const tokenStart = computed(
  () => filterContext(props.modelValue, caret.value, props.keys)?.token.start ?? 0,
)
const wanted = computed(() => {
  if (!typing.value) return undefined
  const key = filterContext(props.modelValue, caret.value, props.keys)?.known?.key
  return key && !props.values?.[key] ? key : undefined
})

watch(wanted, (key) => key && emit('requestValues', key))
// A query set from outside, such as a discarded view, is not typing.
watch(
  () => props.modelValue,
  (query) => {
    if (query === sent) return
    typing.value = false
    void nextTick(syncScroll)
  },
)

function syncScroll() {
  scroll.value = input.value?.scrollLeft ?? 0
}

function reveal() {
  document.getElementById(`${id}-${current.value}`)?.scrollIntoView?.({ block: 'nearest' })
}

function change(query: string, at: number, suggest: boolean) {
  sent = query
  caret.value = at
  active.value = 0
  arrowed.value = false
  typing.value = suggest
  emit('update:modelValue', query)
  void nextTick(() => {
    syncScroll()
    reveal()
  })
}

function onInput(event: Event) {
  const el = event.target as HTMLInputElement
  change(el.value, el.selectionStart ?? el.value.length, true)
}

function pick(choice: FilterSuggestion) {
  const next = applyFilterSuggestion(props.modelValue, caret.value, choice)
  change(next.query, next.caret, choice.more)
  void nextTick(() => {
    input.value?.focus()
    input.value?.setSelectionRange(next.caret, next.caret)
    syncScroll()
  })
}

function clear() {
  change('', 0, false)
  input.value?.focus()
}

function dismiss() {
  typing.value = false
}

function move(step: number) {
  const size = suggestions.value.length
  active.value = (current.value + step + size) % size
  arrowed.value = true
  void nextTick(reveal)
}

// Tab keeps moving focus until a value is typed or an option is arrowed to.
function tabPicks() {
  return arrowed.value || !awaitsValue(props.modelValue, caret.value, props.keys)
}

function onKeydown(event: KeyboardEvent) {
  // Safari reports the key that ends an IME composition only as 229.
  if (event.isComposing || event.keyCode === 229) return
  if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return dismiss()
  if (!open.value) return
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault()
    move(event.key === 'ArrowDown' ? 1 : -1)
  } else if (event.key === 'Enter' || (event.key === 'Tab' && !event.shiftKey && tabPicks())) {
    event.preventDefault()
    pick(suggestions.value[current.value]!)
  } else if (event.key === 'Escape') {
    event.preventDefault()
    event.stopPropagation()
    dismiss()
  }
}

function name(choice: FilterSuggestion) {
  const field = { field: choice.label.toLowerCase() }
  if (choice.kind === 'none') return t('filterBar.none', field)
  if (choice.kind === 'has') return t('filterBar.has', field)
  if (choice.kind === 'exclude') return t('filterBar.exclude', field)
  return choice.label
}
</script>

<template>
  <div :class="styles.bar" role="search">
    <PynIcon name="search" :class="styles.icon" />
    <div :class="styles.field">
      <div :class="styles.mirror" aria-hidden="true">
        <div :class="styles.text" :style="{ transform: `translateX(${-scroll}px)` }">
          <span
            v-for="(segment, i) in segments"
            :key="i"
            :class="segment.chosen && styles.chosen"
            >{{ segment.text }}</span
          >
        </div>
      </div>
      <input
        ref="input"
        :class="styles.input"
        :value="modelValue"
        type="text"
        role="combobox"
        aria-autocomplete="list"
        :aria-expanded="open"
        :aria-controls="`${id}-list`"
        :aria-activedescendant="open ? `${id}-${current}` : undefined"
        :aria-label="t('filterBar.label')"
        :placeholder="t('filterBar.label')"
        autocomplete="off"
        autocapitalize="off"
        spellcheck="false"
        @input="onInput"
        @keydown="onKeydown"
        @keyup="syncScroll"
        @click="(dismiss(), syncScroll())"
        @scroll="syncScroll"
        @blur="(dismiss(), syncScroll())"
      />
      <div
        v-show="open"
        :class="styles.anchor"
        :style="{ '--start': `${tokenStart}ch`, '--scroll': `${scroll}px` }"
      >
        <ul
          :id="`${id}-list`"
          :class="styles.list"
          role="listbox"
          :aria-label="t('filterBar.suggestions')"
          @mousedown.prevent
        >
          <!-- eslint-disable-next-line vuejs-accessibility/click-events-have-key-events, vuejs-accessibility/interactive-supports-focus -- the combobox keeps focus and handles the keys -->
          <li
            v-for="(choice, i) in suggestions"
            :id="`${id}-${i}`"
            :key="choice.insert"
            :class="[styles.option, i === current && styles.active]"
            role="option"
            :aria-selected="i === current"
            @click="pick(choice)"
          >
            <span
              :class="[styles.dot, choice.color && styles.coloured]"
              :style="
                choice.color
                  ? { backgroundColor: labelHex(choice.color) ?? choice.color }
                  : undefined
              "
              aria-hidden="true"
            />
            <span :class="styles.option_text">
              <span :class="styles.name">{{ name(choice) }}</span>
              <span v-if="choice.description" :class="styles.description">{{
                choice.description
              }}</span>
            </span>
          </li>
        </ul>
      </div>
    </div>
    <span role="status" :class="count === undefined ? styles.hidden : styles.count">
      <template v-if="count !== undefined">
        <span aria-hidden="true">{{ n(count) }}</span>
        <span :class="styles.hidden">{{ t('filterBar.matches', count) }}</span>
      </template>
    </span>
    <button
      v-if="modelValue"
      type="button"
      :class="styles.clear"
      :aria-label="t('filterBar.clear')"
      @click="clear"
    >
      <PynIcon name="close" />
    </button>
  </div>
</template>

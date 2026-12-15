<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, useId, watch } from 'vue'
import PynIcon from './PynIcon.vue'
import styles from '../styles/PynPickerList.module.scss'
import { useT } from '../state/i18n.state'
import type { PickerOption } from '../types/picker-list.types'

const props = withDefaults(
  defineProps<{
    options: PickerOption[]
    /** The `value` of every chosen option. */
    modelValue: string[]
    /** Text of the button that opens the list. */
    label: string
    searchLabel?: string
    listLabel?: string
    noResultsLabel?: string
    moreLabel?: string
    loadingLabel?: string
    /** Filter the options here; turn off when the page searches and passes the matches. */
    filter?: boolean
    /** More options exist than are loaded; shows a button that emits `more`. */
    hasMore?: boolean
    loading?: boolean
    disabled?: boolean
  }>(),
  { filter: true },
)
const emit = defineEmits<{
  'update:modelValue': [value: string[]]
  search: [query: string]
  more: []
}>()
const { t } = useT()

const uid = useId()
const listId = `${uid}-list`
const root = ref<HTMLElement | null>(null)
const trigger = ref<HTMLButtonElement | null>(null)
const field = ref<HTMLInputElement | null>(null)
const list = ref<HTMLElement | null>(null)
const open = ref(false)
const query = ref('')
const active = ref(0)
const announcement = ref('')

const shown = computed(() => {
  const q = query.value.trim().toLowerCase()
  if (!props.filter || !q) return props.options
  return props.options.filter((o) => `${o.label} ${o.description ?? ''}`.toLowerCase().includes(q))
})
const activeId = computed(() =>
  shown.value[active.value] ? `${uid}-opt-${active.value}` : undefined,
)
const chosen = (value: string) => props.modelValue.includes(value)

function choose(o: PickerOption) {
  const adding = !chosen(o.value)
  emit(
    'update:modelValue',
    adding ? [...props.modelValue, o.value] : props.modelValue.filter((v) => v !== o.value),
  )
  announcement.value = adding
    ? t('pickerList.added', { name: o.label })
    : t('pickerList.removed', { name: o.label })
}

async function show() {
  if (props.disabled) return
  open.value = true
  query.value = ''
  active.value = 0
  emit('search', '')
  await nextTick()
  field.value?.focus()
}

function close(refocus: boolean) {
  open.value = false
  if (refocus) trigger.value?.focus()
}

function move(to: number) {
  const n = shown.value.length
  if (!n) return
  active.value = ((to % n) + n) % n
  void nextTick(() =>
    list.value?.querySelector(`[id="${activeId.value}"]`)?.scrollIntoView?.({ block: 'nearest' }),
  )
}

function fieldKey(e: KeyboardEvent) {
  if (e.key === 'ArrowDown') move(active.value + 1)
  else if (e.key === 'ArrowUp') move(active.value - 1)
  else if (e.key === 'Home') move(0)
  else if (e.key === 'End') move(shown.value.length - 1)
  else if (e.key === 'Enter') {
    const o = shown.value[active.value]
    if (o) choose(o)
  } else if (e.key === 'Escape') {
    e.stopPropagation()
    close(true)
  } else return
  e.preventDefault()
}

// Escape closes only the open list, never an enclosing dialog.
function triggerKey(e: KeyboardEvent) {
  if (!open.value && e.key === 'ArrowDown') {
    e.preventDefault()
    void show()
  } else if (open.value && e.key === 'Escape') {
    e.preventDefault()
    e.stopPropagation()
    close(false)
  }
}

// Tab moves through the panel (such as Show more) and closes it only on leaving.
function leave(e: FocusEvent) {
  const to = e.relatedTarget as Node | null
  if (open.value && to && root.value && !root.value.contains(to)) close(false)
}

const away = (e: Event) => {
  if (root.value && !e.composedPath().includes(root.value)) close(false)
}
watch(open, (o) => {
  if (o) document.addEventListener('mousedown', away)
  else document.removeEventListener('mousedown', away)
})
watch(query, (q) => {
  active.value = 0
  emit('search', q)
})
onBeforeUnmount(() => document.removeEventListener('mousedown', away))
defineExpose({ focus: () => trigger.value?.focus() })
</script>

<template>
  <div ref="root" :class="styles.root" @focusout="leave">
    <button
      ref="trigger"
      type="button"
      :class="styles.trigger"
      aria-haspopup="listbox"
      :aria-expanded="open"
      :aria-controls="open ? listId : undefined"
      :disabled="disabled"
      @click="open ? close(false) : show()"
      @keydown="triggerKey"
    >
      <span>{{ label }}</span>
      <span v-if="modelValue.length" :class="styles.count" data-test="count">{{
        modelValue.length
      }}</span>
      <PynIcon name="chevron" />
    </button>
    <div v-if="open" :class="styles.panel">
      <input
        ref="field"
        v-model="query"
        :class="styles.search"
        type="text"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded="true"
        :aria-controls="listId"
        :aria-activedescendant="activeId"
        :aria-label="searchLabel ?? t('pickerList.search')"
        :placeholder="searchLabel ?? t('pickerList.search')"
        autocomplete="off"
        @keydown="fieldKey"
      />
      <ul
        :id="listId"
        ref="list"
        :class="styles.list"
        role="listbox"
        aria-multiselectable="true"
        :aria-busy="loading"
        :aria-label="listLabel ?? label"
      >
        <!-- eslint-disable-next-line vuejs-accessibility/click-events-have-key-events, vuejs-accessibility/interactive-supports-focus -- focus stays on the combobox input (aria-activedescendant), which handles the keys -->
        <li
          v-for="(o, i) in shown"
          :id="`${uid}-opt-${i}`"
          :key="o.value"
          role="option"
          :aria-selected="chosen(o.value)"
          :class="[styles.option, i === active && styles.active, chosen(o.value) && styles.chosen]"
          @mousedown.prevent
          @click="choose(o)"
          @mousemove="active = i"
        >
          <span :class="styles.mark" aria-hidden="true">{{ chosen(o.value) ? '✓' : '' }}</span>
          <span :class="styles.text">
            <span :class="styles.name"
              >{{ o.label }}<span v-if="o.tag" :class="styles.tag">{{ o.tag }}</span></span
            >
            <span v-if="o.description" :class="styles.description">{{ o.description }}</span>
            <span v-if="o.note" :class="styles.note">{{ o.note }}</span>
          </span>
        </li>
      </ul>
      <p v-if="!shown.length && !loading" :class="styles.none">
        {{ noResultsLabel ?? t('pickerList.none') }}
      </p>
      <p v-if="loading" :class="styles.none" role="status">
        {{ loadingLabel ?? t('pickerList.loading') }}
      </p>
      <button v-else-if="hasMore" type="button" :class="styles.more" @click="emit('more')">
        {{ moreLabel ?? t('pickerList.more') }}
      </button>
    </div>
    <p :class="styles.hidden" role="status" aria-live="polite">{{ announcement }}</p>
  </div>
</template>

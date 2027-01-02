<script setup lang="ts">
import { computed, inject, ref, useId, watch } from 'vue'
import PynIcon from './PynIcon.vue'
import PynLabelChip from './PynLabelChip.vue'
import PynMenu from './PynMenu.vue'
import styles from '../styles/PynBoardTableCell.module.scss'
import { useT } from '../state/i18n.state'
import { chosenOptions, optionsOf, seenOptions, valuesOf } from '../state/board-table.state'
import type { MenuItem } from '../types/shell.types'
import type { BoardField, BoardFieldValue, BoardTableRow } from '../types/board-table.types'

const props = defineProps<{
  field: BoardField
  row: BoardTableRow
  /** Several values take more lines instead of being cut off. */
  wrap?: boolean
}>()
const emit = defineEmits<{
  edit: [value: BoardFieldValue]
  open: []
  search: [query: string]
}>()
const { t } = useT()
const errorId = useId()

const issue = computed(() => `#${props.row.number}`)
const editable = computed(() => !!props.row.canEdit && props.field.type !== 'readonly')
const choice = computed(() => props.field.type === 'single' || props.field.type === 'multi')
const pending = computed(() => !!props.row.pending?.includes(props.field.key))
const error = computed(() => props.row.errors?.[props.field.key])
const seen = inject(seenOptions, () => new Map(), true)
const chosen = computed(() => chosenOptions(props.field, props.row, seen))
const text = computed(() => chosen.value.map((o) => o.label).join(', '))
/** A multi choice sent and not yet shown by the row; the next pick builds on it. */
const latest = ref<string[] | null>(null)
const picked = computed(() => latest.value ?? valuesOf(props.field, props.row))
watch(
  [() => JSON.stringify(valuesOf(props.field, props.row)), pending, error],
  ([values, busy, failed], [before, wasBusy, hadFailed]) => {
    if (values !== before || (wasBusy && !busy) || failed !== hadFailed) latest.value = null
  },
)

const query = ref('')
const options = computed(() => optionsOf(props.field, props.row))
const dialog = computed(() => props.field.searchable || (options.value?.length ?? 0) > 8)
const items = computed<MenuItem[]>(() => {
  if (!options.value) return [{ id: 'loading', label: t('boardTable.loadingOptions'), note: true }]
  const q = query.value.trim().toLowerCase()
  const values = picked.value
  const listed = new Set(options.value.map((o) => o.value))
  // Chosen values the options no longer list stay, so they can be unchecked.
  const matches = [...chosen.value.filter((o) => !listed.has(o.value)), ...options.value].filter(
    (o) => props.field.searchable || !q || o.label.toLowerCase().includes(q),
  )
  if (!matches.length) return [{ id: 'none', label: t('boardTable.noMatches'), note: true }]
  const list: MenuItem[] = matches.map((o) => ({
    id: `o:${o.value}`,
    label: o.label,
    checked: values.includes(o.value),
    color: o.color,
    avatar: o.avatar,
    mark: o.team ? 'users' : undefined,
    disabled: pending.value,
  }))
  if (props.field.type === 'single' && !props.field.required && values.length)
    list.push({ id: 'separator', label: '', separator: true }, clearItem())
  return list
})
const clearItem = (): MenuItem => ({
  id: 'clear',
  label: t('boardTable.clear'),
  disabled: pending.value,
})

function pick(id: string) {
  if (pending.value) return
  if (id === 'clear') return emit('edit', null)
  const value = id.slice(2)
  const values = picked.value
  if (props.field.type === 'single') {
    if (values[0] !== value) emit('edit', value)
    return
  }
  const next = values.includes(value) ? values.filter((v) => v !== value) : [...values, value]
  latest.value = next
  emit('edit', next)
}

function toggled(open: boolean) {
  if (!open) return
  latest.value = null
  query.value = ''
  emit('open')
}
watch(query, (q) => {
  if (props.field.searchable) emit('search', q)
})

const current = computed(() => String(props.row.values[props.field.key] ?? ''))
/** What was typed and not yet shown by the row; kept when the write is refused. */
const draft = ref<string | null>(null)
const invalid = ref(false)
let sent: string | null = null
watch(current, (_, before) => {
  const typing = draft.value?.trim()
  // Text not yet sent survives a change from outside.
  if (typing !== undefined && typing !== sent && typing !== before) return
  revert()
})

function typed(e: Event) {
  draft.value = (e.target as HTMLInputElement).value
  invalid.value = false
}
function commit() {
  const value = draft.value?.trim()
  if (value === undefined || pending.value || (value === sent && !error.value)) return
  if (value === current.value) return revert()
  const number = props.field.type === 'number' && value !== '' ? Number(value) : null
  if (number !== null && !Number.isFinite(number)) {
    invalid.value = true
    return
  }
  sent = value
  emit('edit', props.field.type === 'number' ? number : value)
}
function revert() {
  draft.value = null
  invalid.value = false
  sent = null
}
function cancel(e: KeyboardEvent) {
  if (draft.value === null) return
  e.preventDefault()
  revert()
}
const message = computed(() => (invalid.value ? t('boardTable.notNumber') : error.value))
</script>

<template>
  <div
    :class="[styles.cell, wrap && styles.wrap]"
    :aria-busy="pending || undefined"
    :data-field="field.key"
  >
    <PynMenu
      v-if="editable && choice"
      :class="styles.menu"
      :label="
        t('boardTable.cell', { field: field.name, issue, value: text || t('boardTable.none') })
      "
      :items="items"
      :multi="field.type === 'multi'"
      :dialog="dialog"
      align="start"
      fixed
      @select="pick"
      @toggle="toggled"
    >
      <span :class="styles.values">
        <template v-for="o in chosen" :key="o.value">
          {{ ' ' }}
          <PynLabelChip v-if="o.color" :name="o.label" :color="o.color" />
          <span v-else :class="styles.value">
            <PynIcon v-if="o.team" name="users" />
            {{ ' ' }}<span :class="styles.text">{{ o.label }}</span>
          </span>
        </template>
      </span>
      <PynIcon name="chevron" :class="styles.caret" />
      <template v-if="dialog" #header>
        <input
          v-model="query"
          :class="styles.search"
          type="text"
          autocomplete="off"
          :aria-label="t('boardTable.search', { field: field.name })"
          :placeholder="t('boardTable.search', { field: field.name })"
        />
      </template>
    </PynMenu>
    <input
      v-else-if="editable"
      :class="styles.input"
      type="text"
      :inputmode="field.type === 'number' ? 'decimal' : undefined"
      :value="draft ?? current"
      :readonly="pending"
      :aria-label="t('boardTable.input', { field: field.name, issue })"
      :aria-invalid="!!message || undefined"
      :aria-describedby="message ? errorId : undefined"
      @input="typed"
      @blur="commit"
      @keydown.enter.prevent="commit"
      @keydown.esc="cancel"
    />
    <span v-else :class="[styles.values, styles.fixed]">
      <template v-for="o in chosen" :key="o.value">
        {{ ' ' }}
        <PynLabelChip v-if="o.color" :name="o.label" :color="o.color" />
        <span v-else :class="styles.value">
          <PynIcon v-if="o.team" name="users" />
          <span :class="styles.text">{{ o.label }}</span>
        </span>
      </template>
    </span>
    <span v-if="pending" :class="styles.spinner" role="status">
      <span :class="styles.hidden">{{ t('boardTable.saving', { field: field.name, issue }) }}</span>
    </span>
    <p v-if="message" :id="errorId" :class="styles.error" role="alert">{{ message }}</p>
  </div>
</template>

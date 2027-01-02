<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, provide, ref } from 'vue'
import PynBoardTableCell from './PynBoardTableCell.vue'
import PynBoardTableTitle from './PynBoardTableTitle.vue'
import PynDrawer from './PynDrawer.vue'
import PynIcon from './PynIcon.vue'
import PynLoading from './PynLoading.vue'
import PynLoadMore from './PynLoadMore.vue'
import PynMenu from './PynMenu.vue'
import styles from '../styles/PynBoardTable.module.scss'
import { useT } from '../state/i18n.state'
import {
  emptyView,
  groupRows,
  holdLayout,
  moveColumn,
  orderedFields,
  seenOptions,
  shownFields,
  sortRows,
} from '../state/board-table.state'
import { slideBy, useRowDrag } from '../state/drag.state'
import type { MenuItem } from '../types/shell.types'
import type {
  BoardField,
  BoardFieldOption,
  BoardFieldValue,
  BoardTableCellRef,
  BoardTableEdit,
  BoardTableGroup,
  BoardTableRow,
  BoardTableSort,
  BoardTableView,
} from '../types/board-table.types'

const props = defineProps<{
  fields: BoardField[]
  rows: BoardTableRow[]
  loading?: boolean
  /** Why the rows could not be loaded. */
  error?: string
  hasMore?: boolean
  loadingMore?: boolean
  /** Offers the add row. */
  canAdd?: boolean
  adding?: boolean
  addError?: string
  addPlaceholder?: string
  /** Every row of a group across pages, by its value (`''` for none); else the rows shown. */
  groupCounts?: Record<string, number>
}>()
const view = defineModel<BoardTableView>('view', { default: emptyView })
/** The row whose side panel is open. */
const openId = defineModel<string | null>('openId', { default: null })
/** The add row's text; the app clears it once the item is added. */
const draft = defineModel<string>('draft', { default: '' })
const emit = defineEmits<{
  edit: [edit: BoardTableEdit]
  rename: [rename: { id: string; title: string }]
  add: [text: string]
  openField: [cell: BoardTableCellRef]
  searchOptions: [search: BoardTableCellRef & { query: string }]
  loadMore: []
}>()
const { t } = useT()

const root = ref<HTMLElement | null>(null)
const announcement = ref('')
const columns = computed(() => shownFields(props.fields, view.value))
/** The row with focus; rows keep their places while there is one. */
const held = ref<string | null>(null)
const layout = computed<{ key: string; groups: BoardTableGroup[] }>((before) => {
  const key = JSON.stringify([view.value.sort, view.value.group])
  const rows = sortRows(props.rows, props.fields, view.value.sort)
  const field = props.fields.find((f) => f.key === view.value.group)
  const live = groupRows(rows, field, t('boardTable.noGroup', { field: field?.name ?? '' }))
  const hold = held.value && before?.key === key
  return { key, groups: hold ? holdLayout(before.groups, live, held.value!) : live }
})
const groups = computed(() => {
  let index = 0
  return layout.value.groups.map((g) => ({
    ...g,
    rows: g.rows.map((row) => ({ row, index: ++index })),
  }))
})
let releasing: ReturnType<typeof setTimeout> | undefined
// Deferred: focus is briefly nowhere when a control replaces itself, such as the title editor.
function release() {
  clearTimeout(releasing)
  releasing = setTimeout(() => {
    const at = document.activeElement?.closest<HTMLElement>('tr[data-row]')
    held.value = at && root.value?.contains(at) ? at.dataset.row! : null
  })
}
onBeforeUnmount(() => clearTimeout(releasing))

/** The open row, or what it last was once it has left `rows`. */
const opened = computed<BoardTableRow | undefined>(
  (before) =>
    props.rows.find((r) => r.id === openId.value) ??
    (before?.id === openId.value ? before : undefined),
)
provide(seenOptions, new Map<string, BoardFieldOption>())
const panelFields = computed(() => orderedFields(props.fields, view.value.order))

const width = (f: BoardField) => f.width ?? '9rem'
const minWidth = computed(
  () => `calc(${['3rem', '18.75rem', ...columns.value.map(width), '3rem'].join(' + ')})`,
)

const patch = (next: Partial<BoardTableView>) => (view.value = { ...view.value, ...next })

async function focusIn(selector: string) {
  await nextTick()
  root.value?.querySelector<HTMLElement>(selector)?.focus()
}
const headButton = (key: string) =>
  focusIn(`th[data-head="${key.replace(/["\\]/g, '\\$&')}"] button`)

function move(from: number, to: number) {
  const field = columns.value[from]
  if (!field || to < 0 || to >= columns.value.length) return
  announcement.value = t('boardTable.moved', {
    field: field.name,
    position: to + 1,
    count: columns.value.length,
  })
  patch({ order: moveColumn(props.fields, view.value, from, to) })
}
const { drag, start } = useRowDrag(move)
// A press on a header's buttons or menu is not a drag.
function startDrag(e: PointerEvent, from: number) {
  if ((e.target as HTMLElement).closest('button, [role="menu"]')) return
  const row = (e.currentTarget as HTMLElement).parentElement!
  start(e, from, () =>
    Array.from(row.querySelectorAll<HTMLElement>('[data-col]'), (el) => el.getBoundingClientRect()),
  )
}
function slide(index: number) {
  const d = drag.value
  if (!d) return undefined
  return { transform: `translateX(${slideBy(d, index)}px)` }
}
const slideClass = (index: number) =>
  drag.value && (drag.value.from === index ? styles.dragged : styles.sliding)

const sorted = (key: string) => (view.value.sort?.key === key ? view.value.sort.direction : null)
const ariaSort = (key: string) => {
  const way = sorted(key)
  if (!way) return undefined
  return way === 'asc' ? 'ascending' : 'descending'
}
function sortItems(key: string): MenuItem[] {
  const way = sorted(key)
  const items: MenuItem[] = [
    { id: 'asc', label: t('boardTable.sortAsc'), icon: 'arrow-up' },
    { id: 'desc', label: t('boardTable.sortDesc'), icon: 'arrow-down' },
  ]
  if (way) items.push({ id: 'unsort', label: t('boardTable.unsort'), icon: 'close' })
  return items
}
function columnItems(field: BoardField, index: number): MenuItem[] {
  const items = sortItems(field.key)
  if (field.type === 'single')
    items.push({
      id: 'group',
      label: view.value.group === field.key ? t('boardTable.ungroup') : t('boardTable.group'),
      icon: 'rows',
    })
  if (index > 0) items.push({ id: 'left', label: t('boardTable.moveLeft'), icon: 'arrow-left' })
  if (index < columns.value.length - 1)
    items.push({ id: 'right', label: t('boardTable.moveRight'), icon: 'chevron-right' })
  items.push({ id: 'hide', label: t('boardTable.hide'), icon: 'eye' })
  return items
}
function columnAction(key: string, id: string) {
  if (id === 'asc' || id === 'desc') {
    const sort: BoardTableSort = { key, direction: id }
    patch({ sort })
  } else if (id === 'unsort') patch({ sort: null })
  else if (id === 'group') patch({ group: view.value.group === key ? null : key })
  else if (id === 'hide') {
    toggleField(key)
    return void focusIn('th[data-add] button')
  } else {
    const from = columns.value.findIndex((f) => f.key === key)
    move(from, from + (id === 'left' ? -1 : 1))
  }
  void headButton(key)
}

const fieldItems = computed<MenuItem[]>(() =>
  panelFields.value.map((f) => ({
    id: f.key,
    label: f.name,
    checked: !view.value.hidden.includes(f.key),
  })),
)
function toggleField(key: string) {
  const hidden = view.value.hidden
  const show = hidden.includes(key)
  const name = props.fields.find((f) => f.key === key)?.name ?? key
  announcement.value = show
    ? t('boardTable.shown', { field: name })
    : t('boardTable.hidden', { field: name })
  patch({ hidden: show ? hidden.filter((k) => k !== key) : [...hidden, key] })
}

const edit = (row: BoardTableRow, field: string, value: BoardFieldValue) =>
  emit('edit', { id: row.id, field, value })
const openField = (row: BoardTableRow, field: string) => emit('openField', { id: row.id, field })
const search = (row: BoardTableRow, field: string, query: string) =>
  emit('searchOptions', { id: row.id, field, query })

function add() {
  const text = draft.value.trim()
  if (text && !props.adding) emit('add', text)
}
</script>

<template>
  <div ref="root" :class="styles.root">
    <p v-if="error" :class="styles.failed" role="alert">{{ error }}</p>
    <PynLoading v-else-if="loading" :label="t('boardTable.loading')" variant="block" />
    <template v-else>
      <div :class="styles.scroll">
        <table :class="styles.table" :style="{ minWidth }" :aria-label="t('boardTable.table')">
          <colgroup>
            <col :class="styles.index" />
            <col />
            <col v-for="f in columns" :key="f.key" :style="{ width: width(f) }" />
            <col :class="styles.index" />
          </colgroup>
          <thead>
            <tr>
              <th scope="col">
                <span :class="styles.hidden">{{ t('boardTable.row') }}</span>
              </th>
              <th scope="col" data-head="title" :aria-sort="ariaSort('title')">
                <div :class="styles.head">
                  <span :class="styles.name">{{ t('boardTable.title') }}</span>
                  <PynIcon
                    v-if="sorted('title')"
                    :name="sorted('title') === 'asc' ? 'arrow-up' : 'arrow-down'"
                  />
                  <PynMenu
                    :class="styles.more"
                    :label="t('boardTable.columnMenu', { field: t('boardTable.title') })"
                    :items="sortItems('title')"
                    fixed
                    @select="columnAction('title', $event)"
                  >
                    <PynIcon name="more" />
                  </PynMenu>
                </div>
              </th>
              <th
                v-for="(f, i) in columns"
                :key="f.key"
                scope="col"
                :class="[styles.movable, slideClass(i)]"
                :style="slide(i)"
                :data-col="i"
                :data-head="f.key"
                :aria-sort="ariaSort(f.key)"
                @pointerdown="startDrag($event, i)"
              >
                <div :class="styles.head">
                  <span :class="styles.name">{{ f.name }}</span>
                  <PynIcon
                    v-if="sorted(f.key)"
                    :name="sorted(f.key) === 'asc' ? 'arrow-up' : 'arrow-down'"
                  />
                  <PynMenu
                    :class="styles.more"
                    :label="t('boardTable.columnMenu', { field: f.name })"
                    :items="columnItems(f, i)"
                    fixed
                    @select="columnAction(f.key, $event)"
                  >
                    <PynIcon name="more" />
                  </PynMenu>
                </div>
              </th>
              <th scope="col" data-add>
                <PynMenu
                  :label="t('boardTable.fields')"
                  :items="fieldItems"
                  multi
                  fixed
                  @select="toggleField"
                >
                  <PynIcon name="plus" />
                </PynMenu>
              </th>
            </tr>
          </thead>
          <tbody v-for="g in groups" :key="g.id">
            <tr v-if="g.name !== null" :class="styles.group">
              <th scope="rowgroup" :colspan="columns.length + 3">
                {{ g.name }}
                <span :class="styles.count">{{
                  t('boardTable.groupCount', groupCounts?.[g.id] ?? g.rows.length)
                }}</span>
              </th>
            </tr>
            <tr
              v-for="{ row, index } in g.rows"
              :key="row.id"
              :data-row="row.id"
              @focusin="held = row.id"
              @focusout="release"
            >
              <td :class="styles.number">{{ index }}</td>
              <th scope="row">
                <PynBoardTableTitle
                  :row="row"
                  @open="openId = row.id"
                  @rename="emit('rename', { id: row.id, title: $event })"
                />
              </th>
              <td v-for="(f, i) in columns" :key="f.key" :class="slideClass(i)" :style="slide(i)">
                <PynBoardTableCell
                  :field="f"
                  :row="row"
                  @edit="edit(row, f.key, $event)"
                  @open="openField(row, f.key)"
                  @search="search(row, f.key, $event)"
                />
              </td>
              <td />
            </tr>
          </tbody>
        </table>
      </div>
      <p v-if="!groups.some((g) => g.rows.length)" :class="styles.empty">
        {{ t('boardTable.empty') }}
      </p>
      <PynLoadMore v-if="hasMore" :busy="loadingMore" @more="emit('loadMore')" />
      <form
        v-if="canAdd"
        :class="styles.add"
        :aria-busy="adding || undefined"
        @submit.prevent="add"
      >
        <PynIcon name="plus" />
        <input
          v-model="draft"
          :class="styles.draft"
          type="text"
          :aria-label="t('boardTable.add')"
          :placeholder="addPlaceholder ?? t('boardTable.addPlaceholder')"
          :readonly="adding"
          :aria-invalid="!!addError || undefined"
        />
        <span v-if="adding" :class="styles.count" role="status">{{ t('boardTable.adding') }}</span>
        <p v-if="addError" :class="styles.failed" role="alert">{{ addError }}</p>
      </form>
    </template>
    <p :class="styles.hidden" role="status" aria-live="polite">{{ announcement }}</p>
    <PynDrawer
      :open="!!opened"
      :title="
        opened
          ? `${opened.repo ? `${opened.repo} ` : ''}#${opened.number}`
          : t('boardTable.closePanel')
      "
      width="28.75rem"
      @close="openId = null"
    >
      <!-- A list of one: handlers of a replaced panel keep their own row. -->
      <div
        v-for="row in opened ? [opened] : []"
        :key="row.id"
        :class="styles.panel"
        data-test="panel"
      >
        <PynBoardTableTitle
          :row="row"
          panel
          @rename="emit('rename', { id: row.id, title: $event })"
        />
        <dl :class="styles.fields">
          <template v-for="f in panelFields" :key="f.key">
            <dt>{{ f.name }}</dt>
            <dd>
              <PynBoardTableCell
                :field="f"
                :row="row"
                wrap
                @edit="edit(row, f.key, $event)"
                @open="openField(row, f.key)"
                @search="search(row, f.key, $event)"
              />
            </dd>
          </template>
        </dl>
        <!-- Description, comments and timeline of the open issue. -->
        <slot name="panel" :row="row" />
      </div>
    </PynDrawer>
  </div>
</template>

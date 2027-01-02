<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import PynBoardAddDialog from './PynBoardAddDialog.vue'
import PynBoardCard from './PynBoardCard.vue'
import PynBoardEditDialog from './PynBoardEditDialog.vue'
import PynBoardSettings from './PynBoardSettings.vue'
import PynBoardStatuses from './PynBoardStatuses.vue'
import PynEmptyState from './PynEmptyState.vue'
import PynIcon from './PynIcon.vue'
import PynLoading from './PynLoading.vue'
import PynLoadMore from './PynLoadMore.vue'
import PynSprintBar from './PynSprintBar.vue'
import PynTeamChip from './PynTeamChip.vue'
import styles from '../styles/PynBoard.module.scss'
import { useT } from '../state/i18n.state'
import { cardBefore, cardKey, cardRef, closesLabel, dropIndex } from '../state/board.state'
import type {
  Board,
  BoardAdd,
  BoardCard,
  BoardColumnData,
  BoardEdit,
  BoardIssueRef,
  BoardMove,
  BoardReorder,
  BoardSettings,
  BoardStatus,
} from '../types/board.types'
import type { IssueStateReason } from '../types/issue.types'
import type {
  Sprint,
  SprintAction,
  SprintDraft,
  SprintEdit,
  SprintEnd,
  SprintFilter,
  SprintWarning,
} from '../types/sprint.types'

const props = defineProps<{
  board: Board
  /** The organization's name. */
  org: string
  /** Matched to the board's statuses by id; a missing one is an empty column. */
  columns: BoardColumnData[]
  /** Offers Edit Board, with deleting it, and Manage Statuses. */
  canManage?: boolean
  loading?: boolean
  /** Why the board could not be loaded. */
  error?: string
  /** A write is running. */
  busy?: boolean
  moveError?: string
  removeError?: string
  addError?: string
  statusAddError?: string
  statusRenameError?: string
  statusReorderError?: string
  statusDeleteError?: string
  statusCloseError?: string
  editError?: string
  titleError?: string
  descriptionError?: string
  deleteError?: string
  /** Offers Board Settings. */
  canManageSettings?: boolean
  /** Absent while they load. */
  settings?: BoardSettings
  settingsError?: string
  /** Without them the board shows nothing about sprints. `canManage` also manages them. */
  sprints?: Sprint[]
  sprintsLoading?: boolean
  /** Completing a sprint can create the next one; `completeSprint` then carries `moveTo: { new }`. */
  completeIntoNew?: boolean
  /** Warns in the completion dialog; load it on `completeSprintOpen`. */
  sprintCompleteWarning?: SprintWarning
  sprintsError?: string
  /** The sprint write that is running. */
  sprintBusy?: SprintAction | null
  sprintCreateError?: string
  sprintEditError?: string
  sprintStartError?: string
  sprintCompleteError?: string
  sprintDeleteError?: string
  addToSprintError?: string
  removeFromSprintError?: string
  /** For the days left and suggested dates; defaults to the current time. */
  now?: Date
  /** Cards can be ordered within a column; leave off while the cards are sorted. */
  reorderable?: boolean
  /** Card titles emit `open`. */
  openable?: boolean
  hideNoStatus?: boolean
  /** Leaves out the title and its buttons, for an app with its own above. */
  hideHeader?: boolean
  /** No dragging, card menus or adding, as for a completed sprint; cards still open. */
  readonly?: boolean
}>()
/** What the board shows; the app loads the columns to match. */
const view = defineModel<SprintFilter>('sprint', { default: 'all' })
/** Whether the status dialog is open. */
const managing = defineModel<boolean>('managing', { default: false })
/** Whether the edit and the settings dialogs are open. */
const editing = defineModel<boolean>('editing', { default: false })
const configuring = defineModel<boolean>('configuring', { default: false })
const emit = defineEmits<{
  editBoard: [edit: BoardEdit]
  deleteBoard: []
  updateSettings: [change: Partial<BoardSettings>]
  setStatusCloses: [change: { id: number; closesAs: IssueStateReason | null }]
  add: [issue: BoardAdd]
  move: [move: BoardMove]
  reorder: [reorder: BoardReorder]
  open: [issue: BoardIssueRef]
  remove: [issue: BoardIssueRef]
  loadMore: [status: number | null]
  addStatus: [name: string]
  renameStatus: [status: BoardStatus]
  reorderStatuses: [ids: number[]]
  deleteStatus: [removal: { id: number; moveTo: number | null }]
  createSprint: [sprint: SprintDraft]
  editSprint: [edit: SprintEdit]
  startSprint: [number: number]
  completeSprint: [end: SprintEnd]
  completeSprintOpen: [number: number]
  deleteSprint: [end: SprintEnd]
  addToSprint: [issue: BoardIssueRef & { sprint: number }]
  removeFromSprint: [issue: BoardIssueRef & { sprint: number }]
}>()
const { t } = useT()

const all = computed<(BoardColumnData & Pick<BoardStatus, 'name' | 'closesAs'>)[]>(() =>
  [{ id: null, name: t('board.noStatus') } as const, ...props.board.statuses].map((s) => ({
    ...(props.columns.find((c) => c.status === s.id) ?? { items: [], count: 0 }),
    status: s.id,
    name: s.name,
    closesAs: 'closesAs' in s ? s.closesAs : null,
  })),
)
const shown = computed(() =>
  props.hideNoStatus ? all.value.filter((c) => c.status !== null) : all.value,
)
const root = ref<HTMLElement | null>(null)

const running = computed(() => props.sprints?.find((s) => s.state === 'running'))
/** The sprint in view, if the view is of one. */
const viewed = computed(() =>
  view.value === 'current' ? running.value : props.sprints?.find((s) => s.number === view.value),
)
const idle = computed(() => view.value === 'current' && !!props.sprints?.length && !running.value)
const showSprint = computed(() => view.value === 'all' || viewed.value?.state === 'completed')

const addingTo = ref<number | null>(null)
const adding = ref(false)
const submitted = ref(false)
function openAdd(status: number | null) {
  addingTo.value = status
  submitted.value = false
  adding.value = true
}
function add(issue: BoardAdd) {
  submitted.value = true
  emit('add', issue)
}
watch(
  () => [props.busy, props.columns.map((c) => c.count).join(' ')] as const,
  ([busy, counts], [wasBusy, before]) => {
    if (!adding.value || !submitted.value) return
    if (counts !== before || (wasBusy && !busy && !props.addError)) adding.value = false
  },
)

const announcement = ref('')
/** The sprint change waiting for its write, to announce it and keep the focus. */
const sprinting = ref<{ key: string; status: number | null; message: string } | null>(null)
function changeSprint(card: BoardCard, number: number, add: boolean) {
  if (props.busy) return
  const sprint = props.sprints?.find((s) => s.number === number)?.title ?? ''
  const issue = `${card.name}#${card.issue.number}`
  announcement.value = ''
  sprinting.value = {
    key: cardKey(card),
    status: card.status,
    message: add
      ? t('board.addedToSprint', { issue, sprint })
      : t('board.removedFromSprint', { issue, sprint }),
  }
  const change = { ...cardRef(card), sprint: number }
  if (add) emit('addToSprint', change)
  else emit('removeFromSprint', change)
}
watch(
  () => props.busy,
  async (busy, wasBusy) => {
    const last = sprinting.value
    if (!last || busy || !wasBusy) return
    sprinting.value = null
    if (!props.addToSprintError && !props.removeFromSprintError) announcement.value = last.message
    await nextTick()
    await refocus(isShown(last.key) ? menuOf(last.key) : addTo(last.status))
  },
)

const dragged = ref<BoardCard | null>(null)
const over = ref<number | null | undefined>(undefined)
const dropAt = ref<{ status: number | null; index: number } | null>(null)
/** The card last moved, to announce it and give it the focus back once it arrives. */
const pending = ref<{
  key: string
  label: string
  status: number | null
  /** The key it should now follow, null for the start; absent for a move between columns. */
  behind?: string | null
} | null>(null)
function remember(card: BoardCard, status: number | null, behind?: string | null) {
  announcement.value = ''
  const label = `${card.name}#${card.issue.number}`
  pending.value = { key: cardKey(card), label, status, behind }
}
function move(card: BoardCard, status: number | null, after?: BoardCard | null) {
  if (props.readonly || props.busy || status === card.status) return
  remember(card, status)
  const place = after === undefined ? {} : { after: after && cardRef(after) }
  emit('move', { ...cardRef(card), from: card.status, status, ...place })
}
function reorder(card: BoardCard, after: BoardCard | null) {
  if (props.readonly || props.busy) return
  remember(card, card.status, after && cardKey(after))
  emit('reorder', { ...cardRef(card), status: card.status, after: after && cardRef(after) })
}
function shift(card: BoardCard, items: BoardCard[], by: -1 | 1) {
  const at = items.indexOf(card)
  reorder(card, items[by < 0 ? at - 2 : at + 1] ?? null)
}
/** Moves the focus unless the user has taken it outside the board. */
async function refocus(selector: string) {
  await nextTick()
  const active = document.activeElement
  if (active && active !== document.body && !root.value?.contains(active)) return
  const to = root.value?.querySelector<HTMLElement>(selector)
  // A card moved into a hidden column leaves nothing of its own to focus.
  ;(to ?? root.value?.querySelector<HTMLElement>('[data-columns]'))?.focus()
}
const menuOf = (key: string) => `[data-card="${key}"] button`
const addTo = (status: number | null) => `[data-column="${status ?? 'none'}"] [data-add-to]`
const isShown = (key: string) => shown.value.some((c) => c.items.some((i) => cardKey(i) === key))
/** The card being removed, to give the focus to its column once it is gone. */
const removing = ref<{ key: string; status: number | null } | null>(null)
function remove(card: BoardCard) {
  removing.value = { key: cardKey(card), status: card.status }
  emit('remove', cardRef(card))
}
watch(
  () => [props.columns, props.removeError, props.busy] as const,
  async () => {
    const last = removing.value
    if (!last) return
    const there = isShown(last.key)
    // A refused removal waits for the card's menu to be enabled again.
    if (there && (!props.removeError || props.busy)) return
    removing.value = null
    await refocus(there ? menuOf(last.key) : addTo(last.status))
  },
  { deep: true },
)
watch(
  () => props.readonly,
  (readonly) => {
    if (!readonly) return
    adding.value = false
    dragEnd()
  },
)
function dragOver(e: DragEvent, status: number | null) {
  if (!dragged.value) return
  e.preventDefault()
  over.value = status
  if (props.reorderable)
    dropAt.value = { status, index: indexAt(e.currentTarget as HTMLElement, e.clientY) }
}
function indexAt(column: HTMLElement, y: number) {
  const cards = Array.from(column.querySelectorAll('[data-card]'), (el) =>
    el.getBoundingClientRect(),
  )
  return dropIndex(
    cards.map((r) => r.top + r.height / 2),
    y,
  )
}
function dragLeave(e: DragEvent) {
  const column = e.currentTarget as HTMLElement
  if (column.contains(e.relatedTarget as Node | null)) return
  over.value = undefined
  dropAt.value = null
}
function drop(e: DragEvent, status: number | null) {
  if (props.readonly || !dragged.value) return
  e.preventDefault()
  place(dragged.value, status, e)
  dragEnd()
}
function place(card: BoardCard, status: number | null, e: DragEvent) {
  if (!props.reorderable) return move(card, status)
  const items = shown.value.find((c) => c.status === status)?.items ?? []
  const key = cardKey(card)
  const after = cardBefore(items, indexAt(e.currentTarget as HTMLElement, e.clientY), key)
  if (status !== card.status) return move(card, status, after)
  const at = items.findIndex((c) => cardKey(c) === key)
  const now = cardBefore(items, at, key)
  if ((after && cardKey(after)) !== (now && cardKey(now))) reorder(card, after)
}
function dragEnd() {
  dragged.value = null
  over.value = undefined
  dropAt.value = null
}
const dropClass = (status: number | null, index: number, count: number) => {
  if (dropAt.value?.status !== status) return undefined
  if (dropAt.value.index === index) return styles.before
  return index === count - 1 && dropAt.value.index === count ? styles.after : undefined
}
watch(
  () => [props.columns, props.moveError, props.busy] as const,
  async ([, , busy], [, , wasBusy]) => {
    if (dragged.value && !isShown(cardKey(dragged.value))) dragEnd()
    const last = pending.value
    // The card's menu is disabled while busy.
    if (!last || busy) return
    if (props.moveError) {
      pending.value = null
      await refocus(menuOf(last.key))
      return
    }
    const column = all.value.find((c) => c.status === last.status)
    const at = column?.items.findIndex((c) => cardKey(c) === last.key) ?? -1
    const reordering = last.behind !== undefined
    const before = at > 0 ? cardKey(column!.items[at - 1]!) : null
    const arrived = at >= 0 && (!reordering || before === last.behind)
    // A finished move may leave the card on a page that is not loaded.
    if (!arrived && !wasBusy) return
    pending.value = null
    if (!column) return
    const named = { issue: last.label, column: column.name }
    if (!reordering) announcement.value = t('board.moved', named)
    else if (arrived)
      announcement.value = t('board.reordered', {
        ...named,
        position: at + 1,
        count: column.count,
      })
    await refocus(arrived || reordering ? menuOf(last.key) : addTo(last.status))
  },
  { deep: true },
)
</script>

<template>
  <div ref="root" :class="styles.page">
    <header v-if="!hideHeader" :class="styles.header">
      <div :class="styles.about">
        <h1 :class="styles.heading">{{ board.title }}</h1>
        <p v-if="board.description" :class="styles.description">{{ board.description }}</p>
        <PynTeamChip v-if="board.team" :name="board.team.name" :href="board.team.href" />
      </div>
      <div :class="styles.actions">
        <button
          v-if="canManage"
          type="button"
          :class="styles.button"
          data-edit
          @click="editing = true"
        >
          {{ t('board.edit') }}
        </button>
        <button
          v-if="canManage"
          type="button"
          :class="styles.button"
          data-manage
          @click="managing = true"
        >
          {{ t('board.manage') }}
        </button>
        <button
          v-if="canManageSettings"
          type="button"
          :class="styles.button"
          data-settings
          @click="configuring = true"
        >
          {{ t('board.settings') }}
        </button>
        <button
          v-if="!readonly"
          type="button"
          :class="styles.primary"
          data-add-issue
          @click="openAdd(null)"
        >
          {{ t('board.addIssue') }}
        </button>
      </div>
    </header>
    <PynSprintBar
      v-if="sprints && !loading && !error"
      v-model:view="view"
      :sprints="sprints"
      :can-manage="canManage"
      :loading="sprintsLoading"
      :complete-into-new="completeIntoNew"
      :complete-warning="sprintCompleteWarning"
      @complete-open="emit('completeSprintOpen', $event)"
      :error="sprintsError"
      :busy="sprintBusy"
      :create-error="sprintCreateError"
      :edit-error="sprintEditError"
      :start-error="sprintStartError"
      :complete-error="sprintCompleteError"
      :delete-error="sprintDeleteError"
      :now="now"
      @create="emit('createSprint', $event)"
      @edit="emit('editSprint', $event)"
      @start="emit('startSprint', $event)"
      @complete="emit('completeSprint', $event)"
      @delete="emit('deleteSprint', $event)"
    />
    <p v-if="addToSprintError" :class="styles.error" role="alert">{{ addToSprintError }}</p>
    <p v-if="removeFromSprintError" :class="styles.error" role="alert">
      {{ removeFromSprintError }}
    </p>
    <p v-if="moveError" :class="styles.error" role="alert">{{ moveError }}</p>
    <p v-if="removeError" :class="styles.error" role="alert">{{ removeError }}</p>
    <PynLoading v-if="loading" variant="block" />
    <p v-else-if="error" :class="styles.error" role="alert">{{ error }}</p>
    <template v-else>
      <div v-if="!board.statuses.length" :class="styles.box">
        <PynEmptyState
          compact
          kind="empty"
          :title="t('board.noStatuses.title')"
          :description="canManage ? t('board.noStatuses.manage') : t('board.noStatuses.read')"
          :primary-label="canManage ? t('board.noStatuses.action') : undefined"
          @primary="managing = true"
        />
      </div>
      <div
        v-if="!idle"
        :class="styles.columns"
        role="region"
        :aria-label="t('board.columns')"
        tabindex="0"
        data-columns
      >
        <!-- eslint-disable-next-line vuejs-accessibility/no-static-element-interactions -- pointer drop target; the card menu moves from the keyboard -->
        <section
          v-for="c in shown"
          :key="c.status ?? 'none'"
          :class="[styles.column, over === c.status && styles.over]"
          :data-column="c.status ?? 'none'"
          @dragover="dragOver($event, c.status)"
          @dragleave="dragLeave"
          @drop="drop($event, c.status)"
        >
          <h2 :class="styles.name">
            <span :class="styles.text">{{ c.name }}</span>
            <span :class="styles.count" aria-hidden="true">{{ c.count }}</span>
            <span :class="styles.hidden">{{ t('board.count', c.count) }}</span>
          </h2>
          <p v-if="c.closesAs" :class="styles.closes" data-closes>
            <PynIcon :name="c.closesAs === 'completed' ? 'check-circle' : 'issue-skipped'" />
            {{ closesLabel(c.closesAs, t) }}
          </p>
          <PynLoading v-if="c.loading" variant="block" />
          <p v-else-if="c.error" :class="styles.error" role="alert">{{ c.error }}</p>
          <ul v-if="c.items.length" :class="styles.cards" :aria-label="c.name">
            <PynBoardCard
              v-for="(card, i) in c.items"
              :key="cardKey(card)"
              :class="dropClass(c.status, i, c.items.length)"
              :openable="openable"
              :up="reorderable && i > 0"
              :down="reorderable && i < c.items.length - 1"
              @open="emit('open', cardRef(card))"
              @shift="shift(card, c.items, $event)"
              :card="card"
              :statuses="board.statuses"
              :busy="busy"
              :readonly="readonly"
              :sprints="sprints"
              :show-sprint="showSprint"
              @add-to-sprint="changeSprint(card, $event, true)"
              @remove-from-sprint="changeSprint(card, $event, false)"
              @move="move(card, $event)"
              @remove="remove(card)"
              @dragstart="dragged = card"
              @dragend="dragEnd"
            />
          </ul>
          <p v-else-if="!c.loading && !c.error && !c.hasMore" :class="styles.empty">
            {{ t('board.emptyColumn') }}
          </p>
          <PynLoadMore
            v-if="c.hasMore && !c.loading"
            :busy="c.loadingMore"
            @more="emit('loadMore', c.status)"
          />
          <button
            v-if="!readonly"
            type="button"
            :class="styles.add"
            data-add-to
            :aria-label="t('board.addTo', { column: c.name })"
            @click="openAdd(c.status)"
          >
            <PynIcon name="plus" />{{ t('board.addIssue') }}
          </button>
        </section>
      </div>
    </template>
    <p :class="styles.hidden" role="status" data-announcement>{{ announcement }}</p>
    <PynBoardAddDialog
      :open="adding && !readonly"
      :org="org"
      :statuses="board.statuses"
      :status="addingTo"
      :busy="busy"
      :error="submitted ? addError : undefined"
      :sprints="sprints"
      :sprint="viewed?.number"
      @add="add"
      @close="adding = false"
    />
    <PynBoardStatuses
      :open="!!canManage && managing"
      :statuses="board.statuses"
      :busy="busy"
      :add-error="statusAddError"
      :rename-error="statusRenameError"
      :reorder-error="statusReorderError"
      :delete-error="statusDeleteError"
      :close-error="statusCloseError"
      @close="managing = false"
      @add="emit('addStatus', $event)"
      @rename="emit('renameStatus', $event)"
      @reorder="emit('reorderStatuses', $event)"
      @delete="emit('deleteStatus', $event)"
      @set-closes="emit('setStatusCloses', $event)"
    />
    <PynBoardEditDialog
      :open="!!canManage && editing"
      :board="board"
      :busy="busy"
      :error="editError"
      :title-error="titleError"
      :description-error="descriptionError"
      :delete-error="deleteError"
      @close="editing = false"
      @save="emit('editBoard', $event)"
      @delete="emit('deleteBoard')"
    />
    <PynBoardSettings
      :open="!!canManageSettings && configuring"
      :settings="settings"
      :busy="busy"
      :error="settingsError"
      @close="configuring = false"
      @change="emit('updateSettings', $event)"
    />
  </div>
</template>

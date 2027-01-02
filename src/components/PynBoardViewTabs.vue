<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import PynIcon from './PynIcon.vue'
import PynMenu from './PynMenu.vue'
import styles from '../styles/PynBoardViewTabs.module.scss'
import { useT } from '../state/i18n.state'
import { movedIds } from '../state/board-view.state'
import { tabSlide, useTabDrag } from '../state/tab-drag.state'
import type { MenuItem } from '../types/shell.types'
import type { BoardViewTab } from '../types/board-view.types'

const props = defineProps<{
  views: BoardViewTab[]
  /** The active view has changes that are not saved. */
  dirty?: boolean
  /** Offers rename, move, duplicate, delete, New View and dragging. */
  canManage?: boolean
  /** Id of the element the tabs switch. */
  panelId?: string
}>()
const active = defineModel<string>('active', { required: true })
const emit = defineEmits<{
  rename: [rename: { id: string; name: string }]
  /** Every view id in the new order. */
  reorder: [ids: string[]]
  duplicate: [id: string]
  delete: [id: string]
  create: []
}>()
const { t } = useT()

const root = ref<HTMLElement | null>(null)
const announcement = ref('')
const activeIndex = computed(() => props.views.findIndex((v) => v.id === active.value))
const current = computed(() => props.views[activeIndex.value])
// The tab in the tab order: the active one, or the first when the app names none.
const stop = computed(() => Math.max(0, activeIndex.value))

const tabs = () => Array.from(root.value?.querySelectorAll<HTMLElement>('[role="tab"]') ?? [])
const focusActive = () => tabs()[stop.value]?.focus()

function move(from: number, to: number) {
  const view = props.views[from]
  if (!view || to < 0 || to >= props.views.length) return
  emit(
    'reorder',
    movedIds(
      props.views.map((v) => v.id),
      from,
      to,
    ),
  )
  announcement.value = t('boardViews.moved', {
    name: view.name,
    position: to + 1,
    total: props.views.length,
  })
}

const spans = () =>
  props.views.map((_, i) => {
    const boxes = Array.from(
      root.value?.querySelectorAll<HTMLElement>(`[data-slot="${i}"]`) ?? [],
      (el) => el.getBoundingClientRect(),
    )
    return {
      left: Math.min(...boxes.map((b) => b.left)),
      right: Math.max(...boxes.map((b) => b.right)),
    }
  })
const { drag, start, cancel, wasDragged } = useTabDrag(spans, move)

function place(index: number, column: number) {
  const dx = drag.value ? tabSlide(drag.value, index) : 0
  return { gridColumn: column, transform: dx ? `translateX(${dx}px)` : undefined }
}
const slideClass = (index: number) =>
  drag.value && (drag.value.from === index ? styles.dragged : styles.sliding)

function select(e: MouseEvent, id: string) {
  // A keyboard click has no detail and never ends a drag.
  if (!(e.detail && wasDragged()) && id !== active.value) active.value = id
}
function onTabKey(e: KeyboardEvent, index: number) {
  const last = props.views.length - 1
  const to: Record<string, number> = {
    ArrowLeft: index ? index - 1 : last,
    ArrowRight: index === last ? 0 : index + 1,
    Home: 0,
    End: last,
  }
  if (!(e.key in to)) return
  e.preventDefault()
  tabs()[to[e.key]!]?.focus()
}

const renaming = ref<string | null>(null)
const draft = ref('')
// The name the field opened with; the app may rename the view while it is open.
let opened = ''
const field = ref<HTMLInputElement[]>([])
async function startRename() {
  if (!current.value) return
  renaming.value = current.value.id
  draft.value = opened = current.value.name
  await nextTick()
  field.value[0]?.focus()
  field.value[0]?.select()
}
async function endRename(save: boolean, refocus: boolean) {
  const view = props.views.find((v) => v.id === renaming.value)
  if (!view) return
  renaming.value = null
  const name = draft.value.trim()
  if (save && name && name !== opened) emit('rename', { id: view.id, name })
  if (!refocus) return
  await nextTick()
  focusActive()
}
function onRenameKey(e: KeyboardEvent) {
  if (e.isComposing || (e.key !== 'Enter' && e.key !== 'Escape')) return
  e.preventDefault()
  e.stopPropagation()
  void endRename(e.key === 'Enter', true)
}

const menu = computed<MenuItem[]>(() => {
  const i = activeIndex.value
  const count = props.views.length
  const item = (id: string, label: string, icon: string) => ({ id, label, icon })
  return [
    item('rename', t('boardViews.rename'), 'edit'),
    ...(i > 0 ? [item('left', t('boardViews.moveLeft'), 'arrow-left')] : []),
    ...(i < count - 1 ? [item('right', t('boardViews.moveRight'), 'arrow-right')] : []),
    item('duplicate', t('boardViews.duplicate'), 'copy'),
    ...(count > 1 ? [item('delete', t('boardViews.delete'), 'trash')] : []),
  ]
})
function choose(id: string) {
  const view = current.value
  if (!view) return
  if (id === 'rename') void startRename()
  else if (id === 'left') move(activeIndex.value, activeIndex.value - 1)
  else if (id === 'right') move(activeIndex.value, activeIndex.value + 1)
  else if (id === 'duplicate') emit('duplicate', view.id)
  else emit('delete', view.id)
}

// The app may replace the views or the active one at any time.
watch(
  () => [active.value, props.canManage, ...props.views.map((v) => v.id)].join('\n'),
  async () => {
    cancel()
    if (!props.canManage || !props.views.some((v) => v.id === renaming.value)) renaming.value = null
    const held = root.value?.contains(document.activeElement)
    await nextTick()
    // A removed tab or menu drops focus to the page.
    if (held && !root.value?.contains(document.activeElement)) focusActive()
  },
)
</script>

<template>
  <div ref="root" :class="styles.strip">
    <div :class="styles.list" role="tablist" :aria-label="t('boardViews.views')">
      <button
        v-for="(view, i) in views"
        :key="view.id"
        type="button"
        role="tab"
        :class="[
          styles.tab,
          view.id === active && styles.active,
          view.id === active && canManage && styles.joined,
          canManage && styles.movable,
          renaming === view.id && styles.covered,
          slideClass(i),
        ]"
        :style="place(i, 2 * i + 1)"
        :data-slot="i"
        :aria-selected="view.id === active"
        :aria-controls="panelId"
        :tabindex="i === stop ? 0 : -1"
        @pointerdown="canManage && start($event, i)"
        @click="select($event, view.id)"
        @keydown="onTabKey($event, i)"
      >
        <PynIcon :name="view.layout" :class="styles.icon" />
        <span :class="styles.name">{{ view.name }}</span>
        <template v-if="dirty && view.id === active">
          <span :class="styles.dot" aria-hidden="true" data-unsaved />
          <span :class="styles.hidden">({{ t('boardViews.unsaved') }})</span>
        </template>
      </button>
    </div>
    <template v-for="(view, i) in views" :key="view.id">
      <input
        v-if="renaming === view.id"
        ref="field"
        v-model="draft"
        :class="styles.rename"
        :style="{ gridColumn: `${2 * i + 1} / span 2` }"
        :aria-label="t('boardViews.name')"
        @keydown="onRenameKey"
        @blur="endRename(true, false)"
      />
    </template>
    <div
      v-if="canManage && current"
      :class="[styles.options, renaming && styles.covered, slideClass(activeIndex)]"
      :style="place(activeIndex, 2 * activeIndex + 2)"
      :data-slot="activeIndex"
    >
      <PynMenu
        :key="current.id"
        :label="t('boardViews.options', { name: current.name })"
        :items="menu"
        align="start"
        fixed
        @select="choose"
        ><PynIcon name="chevron" :class="styles.icon"
      /></PynMenu>
    </div>
    <button
      v-if="canManage"
      type="button"
      :class="styles.create"
      :style="{ gridColumn: 2 * views.length + 1 }"
      @click="emit('create')"
    >
      <PynIcon name="plus" />{{ t('boardViews.newView') }}
    </button>
    <p :class="styles.hidden" role="status">{{ announcement }}</p>
  </div>
</template>

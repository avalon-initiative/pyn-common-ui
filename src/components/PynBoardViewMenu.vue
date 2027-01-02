<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, useId, watch } from 'vue'
import PynIcon from './PynIcon.vue'
import PynSegmentedControl from './PynSegmentedControl.vue'
import PynSelect from './PynSelect.vue'
import styles from '../styles/PynBoardViewMenu.module.scss'
import { useT } from '../state/i18n.state'
import { fieldChoices, sortFor, withField } from '../state/board-view.state'
import type {
  BoardViewFieldChoice,
  BoardViewLayout,
  BoardViewSettings,
} from '../types/board-view.types'

const props = defineProps<{
  fields: BoardViewFieldChoice[]
  /** Offers Discard, and Save View to a manager. */
  dirty?: boolean
  canManage?: boolean
  saving?: boolean
}>()
const view = defineModel<BoardViewSettings>('view', { required: true })
const emit = defineEmits<{ save: []; discard: [] }>()
const { t } = useT()

const root = ref<HTMLElement | null>(null)
const trigger = ref<HTMLButtonElement | null>(null)
const panel = ref<HTMLElement | null>(null)
const open = ref(false)
const panelId = useId()

const set = (change: Partial<BoardViewSettings>) => (view.value = { ...view.value, ...change })
const layout = computed({
  get: () => view.value.layout as string,
  set: (v) => set({ layout: v as BoardViewLayout }),
})
const group = computed({
  get: () => view.value.group ?? '',
  set: (v) => set({ group: v || null }),
})
const slice = computed({
  get: () => view.value.slice ?? '',
  set: (v) => set({ slice: v || null }),
})
const sort = computed({
  get: () => view.value.sort?.key ?? '',
  set: (v) => set({ sort: sortFor(view.value.sort, v) }),
})

const layouts = computed(() => [
  { value: 'table', label: t('boardViews.table') },
  { value: 'board', label: t('boardViews.board') },
  { value: 'roadmap', label: t('boardViews.roadmap') },
])
const nothing = computed(() => ({ value: '', label: t('boardViews.nothing') }))
const groups = computed(() => [
  nothing.value,
  ...fieldChoices(props.fields.filter((f) => f.groupable)),
])
const slices = computed(() => [
  nothing.value,
  ...fieldChoices(props.fields.filter((f) => f.sliceable)),
])
const sorts = computed(() => [
  { value: '', label: t('boardViews.manual') },
  { value: 'title', label: t('boardViews.title') },
  ...fieldChoices(props.fields.filter((f) => f.sortable !== false)),
])

function close(refocus: boolean) {
  open.value = false
  if (refocus) trigger.value?.focus()
}
async function toggle() {
  if (open.value) return close(true)
  open.value = true
  await nextTick()
  panel.value?.querySelector<HTMLElement>('input:checked, select, input')?.focus()
}
function onKey(e: KeyboardEvent) {
  if (e.key !== 'Escape' || e.defaultPrevented || !open.value) return
  e.preventDefault()
  close(true)
}
const outside = (node: EventTarget | null) => !!node && !root.value?.contains(node as Node)
const away = (e: Event) => {
  if (root.value && !e.composedPath().includes(root.value)) close(false)
}
function leave(e: FocusEvent) {
  if (open.value && outside(e.relatedTarget)) close(false)
}
const unlisten = () => document.removeEventListener('click', away)
watch(open, (o) => (o ? document.addEventListener('click', away) : unlisten()))
onBeforeUnmount(unlisten)

// aria-disabled keeps focus during the save, so the click still arrives.
function act(action: 'save' | 'discard') {
  if (props.saving) return
  if (action === 'save') emit('save')
  else emit('discard')
}

// Save View and Discard go away with the changes; focus moves to View.
watch(
  () => props.dirty,
  async () => {
    const held = root.value?.contains(document.activeElement)
    await nextTick()
    if (held && !root.value?.contains(document.activeElement)) trigger.value?.focus()
  },
)
</script>

<template>
  <!-- eslint-disable-next-line vuejs-accessibility/no-static-element-interactions -- delegated Escape and focus leaving from the controls inside -->
  <div ref="root" :class="styles.bar" @keydown="onKey" @focusout="leave">
    <template v-if="dirty">
      <button
        type="button"
        :class="styles.button"
        :aria-disabled="saving || undefined"
        @click="act('discard')"
      >
        {{ t('boardViews.discard') }}
      </button>
      <button
        v-if="canManage"
        type="button"
        :class="styles.save"
        :aria-disabled="saving || undefined"
        @click="act('save')"
      >
        {{ saving ? t('boardViews.saving') : t('boardViews.save') }}
      </button>
    </template>
    <div :class="styles.anchor">
      <button
        ref="trigger"
        type="button"
        :class="styles.button"
        aria-haspopup="dialog"
        :aria-expanded="open"
        :aria-controls="open ? panelId : undefined"
        data-view
        @click="toggle"
      >
        <PynIcon name="settings" />{{ t('boardViews.view') }}
      </button>
      <div
        v-if="open"
        :id="panelId"
        ref="panel"
        :class="styles.panel"
        role="dialog"
        :aria-label="t('boardViews.viewSettings')"
      >
        <PynSegmentedControl
          v-model="layout"
          :legend="t('boardViews.layout')"
          :options="layouts"
          show-legend
        />
        <PynSelect v-model="group" :label="t('boardViews.groupBy')" :options="groups" />
        <PynSelect v-model="sort" :label="t('boardViews.sortBy')" :options="sorts" />
        <PynSelect
          v-if="slices.length > 1"
          v-model="slice"
          :label="t('boardViews.sliceBy')"
          :options="slices"
        />
        <hr v-if="fields.length" :class="styles.rule" />
        <fieldset v-if="fields.length" :class="styles.fields">
          <legend :class="styles.legend">{{ t('boardViews.shownFields') }}</legend>
          <label v-for="f in fields" :key="f.key" :class="styles.field">
            <input
              type="checkbox"
              :checked="!view.hidden.includes(f.key)"
              @change="view = withField(view, f.key, ($event.target as HTMLInputElement).checked)"
            />
            {{ f.name }}
          </label>
        </fieldset>
      </div>
    </div>
  </div>
</template>

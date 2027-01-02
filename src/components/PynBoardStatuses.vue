<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import PynConfirmDialog from './PynConfirmDialog.vue'
import PynDialog from './PynDialog.vue'
import PynIcon from './PynIcon.vue'
import PynSelect from './PynSelect.vue'
import PynTextField from './PynTextField.vue'
import styles from '../styles/PynBoardStatuses.module.scss'
import { useT } from '../state/i18n.state'
import { closesLabel, MAX_STATUS_NAME, reordered } from '../state/board.state'
import type { BoardStatus } from '../types/board.types'
import type { IssueStateReason } from '../types/issue.types'

const props = defineProps<{
  open: boolean
  statuses: BoardStatus[]
  busy?: boolean
  addError?: string
  renameError?: string
  reorderError?: string
  deleteError?: string
  closeError?: string
}>()
const emit = defineEmits<{
  close: []
  add: [name: string]
  rename: [status: BoardStatus]
  reorder: [ids: number[]]
  delete: [removal: { id: number; moveTo: number | null }]
  setCloses: [change: { id: number; closesAs: IssueStateReason | null }]
}>()
const { t } = useT()
const root = ref<HTMLElement | null>(null)
const focus = async (selector: string) => {
  await nextTick()
  root.value?.querySelector<HTMLElement>(selector)?.focus()
}

const name = ref('')
const tried = ref(false)
const problem = computed(() =>
  tried.value && !name.value.trim() ? t('boardStatuses.problem') : undefined,
)
const added = ref(false)
function add() {
  tried.value = true
  if (!name.value.trim() || props.busy) return
  added.value = true
  emit('add', name.value.trim())
}
// The field keeps its text until the status is there.
watch(
  () => props.statuses.length,
  (count, before) => {
    if (!added.value || count <= before) return
    added.value = false
    tried.value = false
    name.value = ''
  },
)

const editing = ref<number | null>(null)
const draft = ref('')
const renameTried = ref(false)
const renameSent = ref(false)
function startRename(s: BoardStatus) {
  editing.value = s.id
  draft.value = s.name
  renameTried.value = false
  renameSent.value = false
  void focus('[data-rename-field] input')
}
function stopRename() {
  const id = editing.value
  editing.value = null
  void focus(`[data-rename="${id}"]`)
}
function rename(s: BoardStatus) {
  renameTried.value = true
  const next = draft.value.trim()
  if (!next || props.busy) return
  if (next === s.name) return stopRename()
  renameSent.value = true
  emit('rename', { id: s.id, name: next })
}
watch(
  () => props.statuses.find((s) => s.id === editing.value)?.name,
  (now) => {
    if (renameSent.value && now === draft.value.trim()) stopRename()
  },
)

const moved = ref<{ id: number; by: -1 | 1 } | null>(null)
function move(id: number, by: -1 | 1) {
  moved.value = { id, by }
  const ids = props.statuses.map((s) => s.id)
  emit('reorder', reordered(ids, id, by))
}
watch(
  () => props.statuses.map((s) => s.id).join(' '),
  () => {
    const last = moved.value
    if (!last) return
    moved.value = null
    const button = (by: number) => `[data-status="${last.id}"] [data-move="${by}"]:not(:disabled)`
    void focus(`${button(last.by)}, ${button(-last.by)}`)
  },
)

const REASONS: IssueStateReason[] = ['completed', 'not_planned', 'duplicate']
const closings = computed(() => [
  { value: '', label: t('boardStatuses.keepsOpen') },
  ...REASONS.map((r) => ({ value: r, label: closesLabel(r, t) })),
])
/** A choice shown until the app answers it; a refusal drops it. */
const chosen = ref<{ id: number; value: string } | null>(null)
const closing = (s: BoardStatus) =>
  chosen.value?.id === s.id ? chosen.value.value : (s.closesAs ?? '')
function setCloses(id: number, value: string) {
  if (props.busy) return
  chosen.value = { id, value }
  emit('setCloses', { id, closesAs: (value || null) as IssueStateReason | null })
}
watch(
  () => [props.busy, props.closeError, props.statuses.map((s) => s.closesAs).join()] as const,
  async ([busy], [wasBusy]) => {
    const last = chosen.value
    if (!last || busy) return
    chosen.value = null
    // A browser drops the focus of a control that gets disabled.
    if (wasBusy && document.activeElement === document.body)
      await focus(`[data-status="${last.id}"] select`)
  },
)

const deletingId = ref<number | null>(null)
const deleting = computed(() => props.statuses.find((s) => s.id === deletingId.value))
const destination = ref('')
const confirmed = ref(false)
const destinations = computed(() => [
  { value: 'none', label: t('board.noStatus') },
  ...props.statuses
    .filter((s) => s.id !== deletingId.value)
    .map((s) => ({ value: String(s.id), label: s.name })),
])
watch(deleting, (status) => {
  if (status || deletingId.value === null) return
  deletingId.value = null
  // After the confirmation gives the focus back to its removed button.
  void nextTick(() => focus('[data-add-status] input'))
})
function askDelete(id: number) {
  deletingId.value = id
  destination.value = ''
  confirmed.value = false
}
function confirmDelete(id: number) {
  if (!destination.value) return
  confirmed.value = true
  emit('delete', {
    id,
    moveTo: destination.value === 'none' ? null : Number(destination.value),
  })
}
watch(
  () => props.open,
  (open) => {
    if (open) return
    editing.value = null
    deletingId.value = null
    name.value = ''
    tried.value = false
  },
)
</script>

<template>
  <PynDialog :open="open" :title="t('boardStatuses.title')" @close="emit('close')">
    <div ref="root" :class="styles.body">
      <ol v-if="statuses.length" :class="styles.rows" :aria-label="t('boardStatuses.list')">
        <li v-for="(s, at) in statuses" :key="s.id" :class="styles.row" :data-status="s.id">
          <form v-if="editing === s.id" :class="styles.form" novalidate @submit.prevent="rename(s)">
            <PynTextField
              v-model="draft"
              :class="styles.field"
              :label="t('boardStatuses.renameLabel', { name: s.name })"
              :maxlength="MAX_STATUS_NAME"
              :counter="false"
              :error="renameTried && !draft.trim() ? t('boardStatuses.problem') : renameError"
              hide-label
              data-rename-field
            />
            <button type="submit" :class="styles.button" :disabled="busy">
              {{ t('boardStatuses.save') }}
            </button>
            <button type="button" :class="styles.button" @click="stopRename">
              {{ t('boardStatuses.cancel') }}
            </button>
          </form>
          <template v-else>
            <span :class="styles.name">{{ s.name }}</span>
            <PynSelect
              :model-value="closing(s)"
              :class="styles.closes"
              :label="t('boardStatuses.closesLabel', { name: s.name })"
              :options="closings"
              :disabled="busy"
              hide-label
              @update:model-value="setCloses(s.id, $event ?? '')"
            />
            <span :class="styles.actions">
              <button
                type="button"
                :class="styles.icon"
                :disabled="busy || at === 0"
                :aria-label="t('boardStatuses.moveUp', { name: s.name })"
                data-move="-1"
                @click="move(s.id, -1)"
              >
                <PynIcon name="arrow-up" />
              </button>
              <button
                type="button"
                :class="styles.icon"
                :disabled="busy || at === statuses.length - 1"
                :aria-label="t('boardStatuses.moveDown', { name: s.name })"
                data-move="1"
                @click="move(s.id, 1)"
              >
                <PynIcon name="arrow-down" />
              </button>
              <button
                type="button"
                :class="styles.button"
                :aria-label="t('boardStatuses.renameNamed', { name: s.name })"
                :data-rename="s.id"
                @click="startRename(s)"
              >
                {{ t('boardStatuses.rename') }}
              </button>
              <button
                type="button"
                :class="styles.danger"
                :aria-label="t('boardStatuses.deleteNamed', { name: s.name })"
                data-delete
                @click="askDelete(s.id)"
              >
                {{ t('boardStatuses.delete') }}
              </button>
            </span>
          </template>
        </li>
      </ol>
      <p v-else :class="styles.none">{{ t('boardStatuses.none') }}</p>
      <p v-if="reorderError" :class="styles.error" role="alert">{{ reorderError }}</p>
      <p v-if="closeError" :class="styles.error" role="alert">{{ closeError }}</p>
      <form :class="styles.form" novalidate data-add-status @submit.prevent="add">
        <PynTextField
          v-model="name"
          :class="styles.field"
          :label="t('boardStatuses.name')"
          :maxlength="MAX_STATUS_NAME"
          :counter="false"
          :error="problem ?? addError"
          autocomplete="off"
        />
        <button type="submit" :class="styles.submit" :disabled="busy">
          {{ t('boardStatuses.add') }}
        </button>
      </form>
    </div>
    <template #footer>
      <button type="button" :class="styles.button" @click="emit('close')">
        {{ t('boardStatuses.done') }}
      </button>
    </template>
    <PynConfirmDialog
      :open="open && !!deleting"
      :title="t('boardStatuses.confirm.title')"
      :confirm-label="t('boardStatuses.confirm.action')"
      :cancel-label="t('boardStatuses.confirm.cancel')"
      danger
      :busy="busy"
      :confirm-disabled="!destination"
      :error="confirmed ? deleteError : undefined"
      @confirm="deleting && confirmDelete(deleting.id)"
      @close="deletingId = null"
    >
      <p>{{ t('boardStatuses.confirm.body', { name: deleting?.name ?? '' }) }}</p>
      <PynSelect
        v-model="destination"
        :label="t('boardStatuses.confirm.destination')"
        :placeholder="t('boardStatuses.confirm.choose')"
        :options="destinations"
      />
    </PynConfirmDialog>
  </PynDialog>
</template>

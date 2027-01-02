<script setup lang="ts">
import { computed, nextTick, ref, shallowRef, useId, watch } from 'vue'
import PynConfirmDialog from './PynConfirmDialog.vue'
import PynEmptyState from './PynEmptyState.vue'
import PynIcon from './PynIcon.vue'
import PynLoading from './PynLoading.vue'
import PynSelect from './PynSelect.vue'
import PynSprintDialog from './PynSprintDialog.vue'
import PynSprintEndDialog from './PynSprintEndDialog.vue'
import styles from '../styles/PynSprintBar.module.scss'
import { useT } from '../state/i18n.state'
import {
  closeWhenDone,
  daysLeft,
  sortSprints,
  sprintDates,
  stateLabel,
} from '../state/sprint.state'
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
  sprints: Sprint[]
  /** Offers Create, Edit, Start, Complete and Delete. */
  canManage?: boolean
  /** Completing also offers a new sprint; `complete` then carries `moveTo: { new }`. */
  completeIntoNew?: boolean
  /** Warns in the completion dialog; load it on `completeOpen`. */
  completeWarning?: SprintWarning
  loading?: boolean
  /** Why the sprints could not be loaded. */
  error?: string
  /** The sprint write that is running. */
  busy?: SprintAction | null
  createError?: string
  editError?: string
  startError?: string
  completeError?: string
  deleteError?: string
  now?: Date
}>()
const view = defineModel<SprintFilter>('view', { default: 'all' })
const emit = defineEmits<{
  create: [sprint: SprintDraft]
  edit: [edit: SprintEdit]
  start: [number: number]
  complete: [end: SprintEnd]
  delete: [end: SprintEnd]
  completeOpen: [number: number]
}>()
const { t } = useT()
const blockedId = useId()

const sorted = computed(() => sortSprints(props.sprints))
const running = computed(() => props.sprints.find((s) => s.state === 'running'))
const shown = computed(() =>
  view.value === 'current' ? running.value : props.sprints.find((s) => s.number === view.value),
)
// The running sprint's entry is `current`, so a saved view follows whichever runs.
const picked = computed({
  get: () => (view.value === running.value?.number ? 'current' : String(view.value)),
  set: (v) => (view.value = /^\d+$/.test(v) ? Number(v) : (v as SprintFilter)),
})
const options = computed(() => [
  { value: 'all', label: t('sprint.all') },
  ...(!running.value && view.value === 'current'
    ? [{ value: 'current', label: t('sprint.current') }]
    : []),
  { value: 'backlog', label: t('sprint.backlog') },
  ...sorted.value.map((s) =>
    s === running.value
      ? { value: 'current', label: t('sprint.currentOption', { title: s.title }) }
      : {
          value: String(s.number),
          label: t('sprint.option', { title: s.title, state: stateLabel(s.state, t) }),
        },
  ),
])
const totals = computed(() => {
  const s = shown.value
  if (!s) return []
  const { open, closed, hidden } = s.issues
  const all = open + closed + (hidden ?? 0)
  if (!all) return []
  return [
    t('sprint.totals.issues', all),
    s.state === 'completed' ? t('sprint.totals.carried', open) : t('sprint.totals.open', open),
    t('sprint.totals.closed', closed),
    ...(hidden ? [t('sprint.totals.hidden', hidden)] : []),
  ]
})
const blocked = computed(() =>
  shown.value?.state === 'planned' && running.value
    ? t('sprint.startBlocked', { title: running.value.title })
    : undefined,
)

const root = ref<HTMLElement | null>(null)
const picker = ref<InstanceType<typeof PynSelect> | null>(null)
const dialog = ref<{ kind: SprintAction; number?: number } | null>(null)
const sent = ref(false)
const target = computed(() => props.sprints.find((s) => s.number === dialog.value?.number))
const working = computed(() => !!props.busy && props.busy === dialog.value?.kind)
/** Keeps the confirm dialogs mounted after closing, so they can restore focus. */
const held = shallowRef<Sprint>()
watch(target, (s) => {
  if (s) held.value = s
})
function open(kind: SprintAction) {
  sent.value = false
  dialog.value = { kind, number: kind === 'create' ? undefined : shown.value?.number }
}
function close() {
  // Closing during the write cancels it, so the next new sprint is someone else's.
  if (working.value && dialog.value?.kind === 'create') creating = false
  dialog.value = null
}
// The button that opened a dialog may be gone after the write.
watch(dialog, async (now) => {
  if (now) return
  await nextTick()
  await nextTick()
  if (document.activeElement && document.activeElement !== document.body) return
  if (picker.value) picker.value.focus()
  else root.value?.focus()
})
function start() {
  sent.value = true
  emit('start', dialog.value!.number!)
}
function end(chosen: SprintEnd) {
  sent.value = true
  if (dialog.value?.kind === 'delete') emit('delete', chosen)
  else emit('complete', chosen)
}
const refused = computed(() => {
  if (dialog.value?.kind === 'start') return props.startError
  if (dialog.value?.kind === 'complete') return props.completeError
  return props.deleteError
})
// A deleted sprint closes its dialog once it is gone from the list.
closeWhenDone(
  () => sent.value && ['start', 'complete', 'delete'].includes(dialog.value?.kind ?? ''),
  () => working.value,
  () => !!refused.value,
  () =>
    (dialog.value?.kind === 'start' && target.value?.state === 'running') ||
    (dialog.value?.kind === 'complete' && target.value?.state === 'completed'),
  close,
)
let creating = false
function create(draft: SprintDraft) {
  creating = true
  sent.value = true
  emit('create', draft)
}
function edit(change: SprintEdit) {
  sent.value = true
  emit('edit', change)
}
watch(
  () => [props.busy === 'create', props.createError] as const,
  ([busy, refusal]) => {
    if (!busy && refusal) creating = false
  },
)
async function viewAll() {
  view.value = 'all'
  await nextTick()
  picker.value?.focus()
}
/** A new sprint is shown, and a deleted one gives way to all issues. */
watch(
  () => props.sprints.map((s) => s.number),
  (now, before) => {
    const added = now.find((n) => !before.includes(n))
    if (creating && added !== undefined) {
      creating = false
      view.value = added
    }
    const gone = (n: number) => before.includes(n) && !now.includes(n)
    if (typeof view.value === 'number' && gone(view.value)) view.value = 'all'
    else if (view.value !== 'all' && before.length && !now.length) view.value = 'all'
    if (dialog.value?.number !== undefined && gone(dialog.value.number)) close()
  },
)
</script>

<template>
  <section ref="root" :class="styles.bar" :aria-label="t('sprint.region')" tabindex="-1">
    <PynLoading v-if="loading" variant="block" />
    <p v-else-if="error" :class="styles.error" role="alert">{{ error }}</p>
    <div v-else-if="!sprints.length" :class="styles.box" data-no-sprint>
      <PynEmptyState
        compact
        kind="empty"
        :title="t('sprint.empty.title')"
        :description="canManage ? t('sprint.empty.manage') : t('sprint.empty.read')"
        :primary-label="canManage ? t('sprint.create') : undefined"
        @primary="open('create')"
      />
    </div>
    <template v-else>
      <div :class="styles.top">
        <PynSelect
          ref="picker"
          v-model="picked"
          :class="styles.picker"
          :label="t('sprint.label')"
          :options="options"
        />
        <button
          v-if="canManage"
          type="button"
          :class="styles.button"
          data-create-sprint
          @click="open('create')"
        >
          <PynIcon name="plus" />{{ t('sprint.create') }}
        </button>
      </div>
      <div v-if="shown" :class="styles.summary" data-sprint-summary>
        <div :class="styles.about">
          <div :class="styles.head">
            <h2 :class="styles.title">{{ shown.title }}</h2>
            <span :class="[styles.state, styles[shown.state]]" data-state>{{
              stateLabel(shown.state, t)
            }}</span>
          </div>
          <p :class="styles.dates">
            <PynIcon name="calendar" />
            <span>{{ sprintDates(shown, t) }}</span>
            <span v-if="shown.state === 'running'"
              >· {{ daysLeft(shown, now ?? new Date(), t) }}</span
            >
          </p>
          <ul v-if="totals.length" :class="styles.totals" data-totals>
            <li v-for="line in totals" :key="line">{{ line }}</li>
          </ul>
          <p v-else-if="shown.state !== 'completed'" :class="styles.muted">
            {{ t('sprint.totals.none') }}
          </p>
        </div>
        <div v-if="canManage" :class="styles.actions">
          <button
            v-if="shown.state === 'planned'"
            type="button"
            :class="styles.primary"
            :disabled="!!busy || !!blocked"
            :aria-describedby="blocked ? blockedId : undefined"
            data-start
            @click="open('start')"
          >
            {{ t('sprint.start') }}
          </button>
          <button
            v-if="shown.state === 'running'"
            type="button"
            :class="styles.primary"
            :disabled="!!busy"
            data-complete
            @click="open('complete')"
          >
            {{ t('sprint.complete') }}
          </button>
          <button
            type="button"
            :class="styles.button"
            :disabled="!!busy"
            data-edit-sprint
            @click="open('edit')"
          >
            {{ t('sprint.edit') }}
          </button>
          <button
            type="button"
            :class="styles.danger"
            :disabled="!!busy"
            data-delete-sprint
            @click="open('delete')"
          >
            {{ t('sprint.delete') }}
          </button>
          <p v-if="blocked" :id="blockedId" :class="styles.blocked">{{ blocked }}</p>
        </div>
      </div>
      <div v-else-if="view === 'current'" :class="styles.box" data-idle>
        <PynEmptyState
          compact
          kind="empty"
          :title="t('sprint.idle.title')"
          :description="canManage ? t('sprint.idle.manage') : t('sprint.idle.read')"
          :primary-label="t('sprint.idle.action')"
          @primary="viewAll"
        />
      </div>
    </template>
    <PynSprintDialog
      :open="!!canManage && (dialog?.kind === 'create' || (dialog?.kind === 'edit' && !!target))"
      :sprint="dialog?.kind === 'edit' ? target : undefined"
      :sprints="sprints"
      :busy="working"
      :error="sent ? (dialog?.kind === 'edit' ? editError : createError) : undefined"
      :now="now"
      @close="close"
      @create="create"
      @edit="edit"
    />
    <PynConfirmDialog
      v-if="held"
      :open="!!canManage && dialog?.kind === 'start' && !!target"
      :title="t('sprint.startDialog.title')"
      :confirm-label="working ? t('sprint.starting') : t('sprint.start')"
      :cancel-label="t('sprint.cancel')"
      :busy="working"
      :error="sent ? startError : undefined"
      @confirm="start"
      @close="close"
    >
      <p>
        {{ t('sprint.startDialog.body', { title: held.title, dates: sprintDates(held, t) }) }}
      </p>
    </PynConfirmDialog>
    <PynSprintEndDialog
      v-if="held"
      :open="!!canManage && (dialog?.kind === 'complete' || dialog?.kind === 'delete') && !!target"
      :kind="dialog?.kind === 'delete' ? 'delete' : 'complete'"
      :sprint="held"
      :sprints="sprints"
      :allow-new="completeIntoNew"
      :warning="completeWarning"
      @opened="emit('completeOpen', $event)"
      :now="now"
      :busy="working"
      :error="sent ? refused : undefined"
      @close="close"
      @confirm="end"
    />
  </section>
</template>

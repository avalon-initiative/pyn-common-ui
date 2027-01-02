<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import PynConfirmDialog from './PynConfirmDialog.vue'
import PynIcon from './PynIcon.vue'
import PynSelect from './PynSelect.vue'
import PynSprintFields from './PynSprintFields.vue'
import styles from '../styles/PynSprintEndDialog.module.scss'
import { useT } from '../state/i18n.state'
import { followingSprint, openSprints, sprintProblems, stateLabel } from '../state/sprint.state'
import type { Sprint, SprintEnd, SprintWarning } from '../types/sprint.types'

const props = defineProps<{
  open: boolean
  kind: 'complete' | 'delete'
  sprint: Sprint
  /** Every sprint of the board; the planned and running ones can take the open issues. */
  sprints: Sprint[]
  /** Completing can also move the open issues into a sprint created with it. */
  allowNew?: boolean
  /** Used for the new sprint's suggested dates; defaults to the current time. */
  now?: Date
  /** Shown when completing; the app loads it for the sprint `opened` names. */
  warning?: SprintWarning
  busy?: boolean
  error?: string
}>()
const emit = defineEmits<{ close: []; confirm: [end: SprintEnd]; opened: [number: number] }>()
const { t } = useT()

const picked = ref('backlog')
const title = ref('')
const startsOn = ref('')
const endsOn = ref('')
const tried = ref(false)
function suggest() {
  const next = followingSprint(props.sprint, props.sprints, props.now ?? new Date(), t)
  title.value = next.title
  startsOn.value = next.startsOn
  endsOn.value = next.endsOn
}
watch(
  [() => props.open, () => props.sprint.number],
  () => {
    picked.value = 'backlog'
    tried.value = false
    suggest()
  },
  { immediate: true },
)
watch(
  [() => props.open && props.kind === 'complete', () => props.sprint.number],
  ([completing, number]) => {
    if (completing) emit('opened', number)
  },
  { immediate: true },
)
const warned = computed(() =>
  typeof props.warning === 'string' ? [] : (props.warning ?? []).filter((w) => w.count > 0),
)
const completed = computed(() => props.sprint.state === 'completed')
/** A sprint completed by this dialog keeps its choice shown until it closes. */
const ended = computed(() => props.kind === 'delete' && completed.value)
const hidden = computed(() => props.sprint.issues.hidden ?? 0)
const others = computed(() =>
  openSprints(props.sprints).filter((s) => s.number !== props.sprint.number),
)
const offersNew = computed(() => !!props.allowNew && props.kind === 'complete')
const creating = computed(() => offersNew.value && picked.value === 'new')
const draft = computed(() => ({
  title: title.value.trim(),
  startsOn: startsOn.value,
  endsOn: endsOn.value,
}))
const problems = computed(() => (tried.value ? sprintProblems(draft.value, t) : {}))
watch(others, (list) => {
  // The asked-for sprint exists now, so a retry after a failed completion does not create it twice.
  const made = list.find(
    (s) =>
      s.title === draft.value.title &&
      s.startsOn === draft.value.startsOn &&
      s.endsOn === draft.value.endsOn,
  )
  if (creating.value) {
    if (made) picked.value = String(made.number)
  } else if (!list.some((s) => String(s.number) === picked.value)) picked.value = 'backlog'
})
const options = computed(() => [
  { value: 'backlog', label: t('sprint.backlog') },
  ...others.value.map((s) => ({
    value: String(s.number),
    label: t('sprint.option', { title: s.title, state: stateLabel(s.state, t) }),
  })),
  ...(offersNew.value ? [{ value: 'new', label: t('sprint.end.newSprint') }] : []),
])
function confirm() {
  if (creating.value) {
    tried.value = true
    if (Object.values(problems.value).some(Boolean)) return
    return emit('confirm', { number: props.sprint.number, moveTo: { new: draft.value } })
  }
  const to = picked.value === 'backlog' ? 'backlog' : Number(picked.value)
  emit('confirm', { number: props.sprint.number, moveTo: ended.value ? null : to })
}
const heading = computed(() => {
  const named = { title: props.sprint.title }
  if (props.kind === 'delete') return t('sprint.end.deleteTitle', named)
  return t('sprint.end.completeTitle', named)
})
const label = computed(() => {
  if (props.kind === 'delete') return props.busy ? t('sprint.deleting') : t('sprint.delete')
  return props.busy ? t('sprint.completing') : t('sprint.complete')
})
</script>

<template>
  <PynConfirmDialog
    :open="open"
    :title="heading"
    :confirm-label="label"
    :cancel-label="t('sprint.cancel')"
    :danger="kind === 'delete'"
    :busy="busy"
    :error="error"
    @confirm="confirm"
    @close="emit('close')"
  >
    <p v-if="ended" :class="styles.text">{{ t('sprint.end.deleteCompleted') }}</p>
    <template v-else>
      <ul :class="styles.counts" data-counts>
        <li>{{ t('sprint.end.closed', sprint.issues.closed) }}</li>
        <li>{{ t('sprint.end.open', sprint.issues.open) }}</li>
        <li v-if="hidden">{{ t('sprint.end.hidden', hidden) }}</li>
      </ul>
      <!-- Always there when completing, so a warning loaded later is announced. -->
      <div v-if="kind === 'complete'" role="status">
        <div
          v-if="typeof warning === 'string' ? warning : warned.length"
          :class="styles.warning"
          data-warning
        >
          <PynIcon name="alert" />
          <p v-if="typeof warning === 'string'">{{ warning }}</p>
          <div v-else>
            <p>{{ t('sprint.end.warning') }}</p>
            <ul>
              <li v-for="w in warned" :key="w.status">
                {{ t('sprint.end.warningCount', { status: w.status, count: w.count }, w.count) }}
              </li>
            </ul>
          </div>
        </div>
      </div>
      <p v-if="kind === 'delete'" :class="styles.text">{{ t('sprint.end.deleteKept') }}</p>
      <PynSelect v-model="picked" :label="t('sprint.end.destination')" :options="options" />
      <form v-if="creating" :class="styles.fresh" novalidate @submit.prevent="confirm">
        <PynSprintFields
          v-model:title="title"
          v-model:starts-on="startsOn"
          v-model:ends-on="endsOn"
          :problems="problems"
          :now="now"
        />
        <!-- Lets Enter in a field submit. -->
        <button type="submit" :disabled="busy" hidden />
      </form>
    </template>
  </PynConfirmDialog>
</template>

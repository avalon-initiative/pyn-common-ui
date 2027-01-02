<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import PynConfirmDialog from './PynConfirmDialog.vue'
import PynSelect from './PynSelect.vue'
import styles from '../styles/PynSprintEndDialog.module.scss'
import { useT } from '../state/i18n.state'
import { openSprints, stateLabel } from '../state/sprint.state'
import type { Sprint, SprintEnd } from '../types/sprint.types'

const props = defineProps<{
  open: boolean
  kind: 'complete' | 'delete'
  sprint: Sprint
  /** Every sprint of the board; the planned and running ones can take the open issues. */
  sprints: Sprint[]
  busy?: boolean
  error?: string
}>()
const emit = defineEmits<{ close: []; confirm: [end: SprintEnd] }>()
const { t } = useT()

const picked = ref('backlog')
watch([() => props.open, () => props.sprint.number], () => (picked.value = 'backlog'))
const completed = computed(() => props.sprint.state === 'completed')
/** A sprint completed by this dialog keeps its choice shown until it closes. */
const ended = computed(() => props.kind === 'delete' && completed.value)
const hidden = computed(() => props.sprint.issues.hidden ?? 0)
const others = computed(() =>
  openSprints(props.sprints).filter((s) => s.number !== props.sprint.number),
)
watch(others, (list) => {
  if (!list.some((s) => String(s.number) === picked.value)) picked.value = 'backlog'
})
const options = computed(() => [
  { value: 'backlog', label: t('sprint.backlog') },
  ...others.value.map((s) => ({
    value: String(s.number),
    label: t('sprint.option', { title: s.title, state: stateLabel(s.state, t) }),
  })),
])
function confirm() {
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
      <p v-if="kind === 'delete'" :class="styles.text">{{ t('sprint.end.deleteKept') }}</p>
      <PynSelect v-model="picked" :label="t('sprint.end.destination')" :options="options" />
    </template>
  </PynConfirmDialog>
</template>

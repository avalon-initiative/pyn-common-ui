<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import PynDialog from './PynDialog.vue'
import PynTextField from './PynTextField.vue'
import styles from '../styles/PynSprintDialog.module.scss'
import { useT } from '../state/i18n.state'
import { closeWhenDone, MAX_SPRINT_TITLE, nextSprint } from '../state/sprint.state'
import type { Sprint, SprintDraft, SprintEdit } from '../types/sprint.types'

const props = defineProps<{
  open: boolean
  /** The sprint being edited; omitted to create one. */
  sprint?: Sprint
  /** Every sprint of the board, for the suggested name and dates. */
  sprints: Sprint[]
  busy?: boolean
  error?: string
  /** Used for the suggested dates; defaults to the current time. */
  now?: Date
}>()
const emit = defineEmits<{ close: []; create: [sprint: SprintDraft]; edit: [edit: SprintEdit] }>()
const { t } = useT()
const form = useId()

const title = ref('')
const startsOn = ref('')
const endsOn = ref('')
const tried = ref(false)
const sent = ref(false)
let known: number[] = []
watch(
  () => [props.open, props.sprint?.number] as const,
  ([open]) => {
    if (!open) return
    const from = props.sprint ?? nextSprint(props.sprints, props.now ?? new Date(), t)
    title.value = from.title
    startsOn.value = from.startsOn
    endsOn.value = from.endsOn
    tried.value = false
    sent.value = false
  },
  { immediate: true },
)
const problems = computed(() => {
  if (!tried.value) return {}
  return {
    title: title.value.trim() ? undefined : t('sprint.form.nameProblem'),
    start: startsOn.value ? undefined : t('sprint.form.dateProblem'),
    end: !endsOn.value
      ? t('sprint.form.dateProblem')
      : endsOn.value < startsOn.value
        ? t('sprint.form.orderProblem')
        : undefined,
  }
})
function save() {
  tried.value = true
  if (Object.values(problems.value).some(Boolean) || props.busy) return
  const draft = { title: title.value.trim(), startsOn: startsOn.value, endsOn: endsOn.value }
  const was = props.sprint
  if (!was) {
    known = props.sprints.map((s) => s.number)
    sent.value = true
    return emit('create', draft)
  }
  const edit: SprintEdit = { number: was.number }
  for (const key of ['title', 'startsOn', 'endsOn'] as const)
    if (draft[key] !== was[key]) edit[key] = draft[key]
  if (Object.keys(edit).length === 1) return emit('close')
  sent.value = true
  emit('edit', edit)
}
closeWhenDone(
  () => props.open && sent.value,
  () => !!props.busy,
  () => !!props.error,
  () => {
    const s = props.sprint
    if (!s) return props.sprints.some((n) => !known.includes(n.number))
    return (
      s.title === title.value.trim() && s.startsOn === startsOn.value && s.endsOn === endsOn.value
    )
  },
  () => emit('close'),
)
const label = computed(() => {
  if (props.sprint) return props.busy ? t('sprint.saving') : t('sprint.form.save')
  return props.busy ? t('sprint.creating') : t('sprint.create')
})
</script>

<template>
  <PynDialog
    :open="open"
    :title="sprint ? t('sprint.form.editTitle') : t('sprint.form.createTitle')"
    size="sm"
    @close="emit('close')"
  >
    <form :id="form" :class="styles.form" novalidate @submit.prevent="save">
      <PynTextField
        v-model="title"
        :label="t('sprint.form.name')"
        :error="problems.title"
        :maxlength="MAX_SPRINT_TITLE"
        :counter="false"
        autocomplete="off"
        required
      />
      <PynTextField
        v-model="startsOn"
        type="date"
        :label="t('sprint.form.start')"
        :error="problems.start"
        required
      />
      <PynTextField
        v-model="endsOn"
        type="date"
        :label="t('sprint.form.end')"
        :error="problems.end"
        required
      />
      <p v-if="error" :class="styles.error" role="alert">{{ error }}</p>
    </form>
    <template #footer>
      <button type="button" :class="styles.cancel" @click="emit('close')">
        {{ t('sprint.cancel') }}
      </button>
      <button type="submit" :form="form" :class="styles.submit" :disabled="busy">
        {{ label }}
      </button>
    </template>
  </PynDialog>
</template>

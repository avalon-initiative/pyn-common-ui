<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import PynDialog from './PynDialog.vue'
import PynSelect from './PynSelect.vue'
import PynTextField from './PynTextField.vue'
import styles from '../styles/PynBoardAddDialog.module.scss'
import { useT } from '../state/i18n.state'
import { parseBoardIssue } from '../state/board.state'
import { openSprints } from '../state/sprint.state'
import type { BoardAdd, BoardStatus } from '../types/board.types'
import type { Sprint } from '../types/sprint.types'

const props = defineProps<{
  open: boolean
  /** The organization whose repositories hold the issues. */
  org: string
  statuses: BoardStatus[]
  /** The status preselected on opening. */
  status: number | null
  busy?: boolean
  error?: string
  /** The board's sprints; with a planned or running one, offers a Sprint choice. */
  sprints?: Sprint[]
  /** The sprint preselected on opening. */
  sprint?: number | null
}>()
const emit = defineEmits<{ close: []; add: [issue: BoardAdd] }>()
const { t } = useT()

const reference = ref('')
const picked = ref('')
const tried = ref(false)
const pickedSprint = ref('')
const choices = computed(() => openSprints(props.sprints ?? []))
watch(
  () => props.open,
  (open) => {
    if (!open) return
    reference.value = ''
    picked.value = props.status === null ? '' : String(props.status)
    tried.value = false
    const preset = choices.value.find((s) => s.number === props.sprint)
    pickedSprint.value = preset ? String(preset.number) : ''
  },
  { immediate: true },
)
const options = computed(() => [
  { value: '', label: t('board.noStatus') },
  ...props.statuses.map((s) => ({ value: String(s.id), label: s.name })),
])
const problem = computed(() =>
  tried.value && !parseBoardIssue(reference.value, props.org) ? t('board.add.problem') : undefined,
)
function add() {
  tried.value = true
  const found = parseBoardIssue(reference.value, props.org)
  if (!found || props.busy) return
  const issue: BoardAdd = { ...found, status: picked.value ? Number(picked.value) : null }
  if (choices.value.length) issue.sprint = pickedSprint.value ? Number(pickedSprint.value) : null
  emit('add', issue)
}
const sprintOptions = computed(() => [
  { value: '', label: t('board.add.backlog') },
  ...choices.value.map((s) => ({ value: String(s.number), label: s.title })),
])
</script>

<template>
  <PynDialog :open="open" :title="t('board.add.title')" size="sm" @close="emit('close')">
    <form :class="styles.form" novalidate @submit.prevent="add">
      <PynTextField
        v-model="reference"
        :label="t('board.add.reference')"
        :placeholder="t('board.add.placeholder')"
        :help="t('board.add.help')"
        :error="problem"
        autocomplete="off"
      />
      <PynSelect v-model="picked" :label="t('board.add.status')" :options="options" />
      <PynSelect
        v-if="choices.length"
        v-model="pickedSprint"
        :label="t('board.add.sprint')"
        :options="sprintOptions"
      />
      <p v-if="error" :class="styles.error" role="alert">{{ error }}</p>
      <div :class="styles.actions">
        <button type="button" :class="styles.cancel" @click="emit('close')">
          {{ t('board.add.cancel') }}
        </button>
        <button type="submit" :class="styles.submit" :disabled="busy">
          {{ busy ? t('board.add.submitting') : t('board.add.submit') }}
        </button>
      </div>
    </form>
  </PynDialog>
</template>

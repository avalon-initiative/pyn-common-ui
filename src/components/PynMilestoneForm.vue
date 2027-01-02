<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import PynDateField from './PynDateField.vue'
import PynTextArea from './PynTextArea.vue'
import PynTextField from './PynTextField.vue'
import styles from '../styles/PynMilestoneForm.module.scss'
import { useT } from '../state/i18n.state'
import { useDirty } from '../state/dirty.state'
import type { Milestone, NewMilestone } from '../types/issue.types'

const props = defineProps<{
  /** The milestone being edited; omitted for a new one. */
  milestone?: Milestone
  submitLabel: string
  busy?: boolean
  error?: string
  titleError?: string
  descriptionError?: string
  dueError?: string
}>()
const emit = defineEmits<{
  save: [milestone: NewMilestone]
  cancel: []
  /** The fields differ from how the form opened; false again when it closes. */
  dirty: [dirty: boolean]
}>()
const { t } = useT()

const title = ref(props.milestone?.title ?? '')
const description = ref(props.milestone?.description ?? '')
const due = ref(props.milestone?.dueOn ?? '')
const tried = ref(false)
const titleProblem = computed(() =>
  tried.value && !title.value.trim() ? t('milestoneForm.problem.title') : undefined,
)

const dirty = useDirty(
  () => [title.value.trim(), description.value.trim(), due.value],
  (value) => emit('dirty', value),
)
onBeforeUnmount(() => dirty.value && emit('dirty', false))

const field = ref<InstanceType<typeof PynTextField> | null>(null)
onMounted(() => field.value?.focus())

const dueField = ref<InstanceType<typeof PynDateField> | null>(null)

function save() {
  tried.value = true
  if (!title.value.trim() || props.busy) return
  // Unreadable text has an empty value, which would clear the date.
  if (dueField.value?.invalid) return dueField.value.focus()
  emit('save', {
    title: title.value.trim(),
    description: description.value.trim(),
    dueOn: due.value || null,
  })
}
</script>

<template>
  <form :class="styles.form" novalidate @submit.prevent="save">
    <PynTextField
      ref="field"
      v-model="title"
      :label="t('milestoneForm.title')"
      :error="titleProblem ?? titleError"
      required
    />
    <PynDateField
      ref="dueField"
      v-model="due"
      :label="t('milestoneForm.due')"
      :error="dueError"
      optional
    />
    <PynTextArea
      v-model="description"
      :label="t('milestoneForm.description')"
      :error="descriptionError"
      :rows="3"
      optional
    />
    <p v-if="error" :class="styles.error" role="alert">{{ error }}</p>
    <div :class="styles.actions">
      <button type="button" :class="styles.cancel" @click="emit('cancel')">
        {{ t('milestoneForm.cancel') }}
      </button>
      <button type="submit" :class="styles.submit" :disabled="busy">
        {{ busy ? t('milestoneForm.saving') : submitLabel }}
      </button>
    </div>
  </form>
</template>

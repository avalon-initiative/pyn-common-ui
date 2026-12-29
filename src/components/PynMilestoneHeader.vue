<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import PynIcon from './PynIcon.vue'
import PynMilestoneForm from './PynMilestoneForm.vue'
import styles from '../styles/PynMilestoneHeader.module.scss'
import { useT } from '../state/i18n.state'
import { isOverdue, milestoneDue, percentDone } from '../state/issue.state'
import type { Milestone, NewMilestone } from '../types/issue.types'

const props = defineProps<{
  milestone: Milestone
  /** Offers Edit, Close and Reopen. */
  canEdit?: boolean
  /** An update or state change is running. */
  busy?: boolean
  saveError?: string
  titleError?: string
  descriptionError?: string
  dueError?: string
  /** Why a close or reopen failed. */
  stateError?: string
  now?: Date
}>()
/** The edit form is open; it closes once the saved milestone arrives. */
const editing = defineModel<boolean>('editing', { default: false })
const emit = defineEmits<{
  update: [milestone: NewMilestone & { number: number }]
  close: [number: number]
  reopen: [number: number]
  dirty: [dirty: boolean]
}>()
const { t } = useT()

const today = computed(() => props.now ?? new Date())
const percent = computed(() =>
  percentDone(props.milestone.closedCount, props.milestone.openCount + props.milestone.closedCount),
)

const submitted = ref(false)
watch(editing, () => (submitted.value = false))
watch(
  () => props.milestone.number,
  () => {
    submitted.value = false
    editing.value = false
  },
)
const failed = computed(
  () => !!(props.saveError || props.titleError || props.descriptionError || props.dueError),
)
watch(failed, (now) => {
  if (now) submitted.value = false
})
watch(
  () =>
    JSON.stringify([
      props.milestone.title,
      props.milestone.description,
      props.milestone.dueOn ?? null,
    ]),
  () => {
    if (submitted.value && !failed.value) editing.value = false
  },
)
function update(next: NewMilestone) {
  const old = props.milestone
  const same =
    next.title === old.title &&
    next.description === old.description &&
    next.dueOn === (old.dueOn ?? null)
  if (same) {
    editing.value = false
    return
  }
  submitted.value = true
  emit('update', { number: old.number, ...next })
}

const opener = ref<HTMLButtonElement | null>(null)
watch(editing, async (open) => {
  if (open) return
  await nextTick()
  opener.value?.focus()
})
</script>

<template>
  <div :class="styles.header">
    <PynMilestoneForm
      v-if="canEdit && editing"
      :key="milestone.number"
      :milestone="milestone"
      :submit-label="t('milestoneList.save')"
      :busy="busy"
      :error="saveError"
      :title-error="titleError"
      :description-error="descriptionError"
      :due-error="dueError"
      @save="update"
      @cancel="editing = false"
      @dirty="emit('dirty', $event)"
    />
    <template v-else>
      <div :class="styles.top">
        <h1 :class="styles.title">{{ milestone.title }}</h1>
        <div v-if="canEdit" :class="styles.actions">
          <button
            ref="opener"
            type="button"
            :class="styles.action"
            :aria-label="t('milestoneList.editNamed', { title: milestone.title })"
            data-edit
            @click="editing = true"
          >
            {{ t('milestoneList.edit') }}
          </button>
          <button
            v-if="milestone.state === 'open'"
            type="button"
            :class="styles.action"
            :disabled="busy"
            :aria-label="t('milestoneList.closeNamed', { title: milestone.title })"
            data-close
            @click="emit('close', milestone.number)"
          >
            {{ t('milestoneList.close') }}
          </button>
          <button
            v-else
            type="button"
            :class="styles.action"
            :disabled="busy"
            :aria-label="t('milestoneList.reopenNamed', { title: milestone.title })"
            data-reopen
            @click="emit('reopen', milestone.number)"
          >
            {{ t('milestoneList.reopen') }}
          </button>
        </div>
      </div>
      <p v-if="stateError" :class="styles.error" role="alert">{{ stateError }}</p>
      <p :class="[styles.due, isOverdue(milestone, today) && styles.late]" data-due>
        <span v-if="milestone.state === 'closed'">{{ t('milestoneList.closed') }} ·</span>
        <PynIcon name="calendar" />{{ milestoneDue(milestone, today, t) }}
      </p>
      <p v-if="milestone.description" :class="styles.description">{{ milestone.description }}</p>
    </template>
    <span :class="styles.track" aria-hidden="true"
      ><span :class="styles.fill" :style="{ width: `${percent}%` }"
    /></span>
    <p :class="styles.numbers" data-numbers>
      <strong>{{ t('milestoneList.complete', { percent }) }}</strong>
      <span>{{ t('milestoneList.openCount', { count: milestone.openCount }) }}</span>
      <span>{{ t('milestoneList.closedCount', { count: milestone.closedCount }) }}</span>
    </p>
  </div>
</template>

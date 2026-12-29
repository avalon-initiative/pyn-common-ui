<script setup lang="ts">
import { computed } from 'vue'
import PynIcon from './PynIcon.vue'
import PynMenu from './PynMenu.vue'
import styles from '../styles/PynIssueStateButton.module.scss'
import { useT } from '../state/i18n.state'
import type { IssueState, IssueStateReason } from '../types/issue.types'

const props = defineProps<{
  state: IssueState
  /** There is comment text, which goes with the change. */
  commenting?: boolean
  disabled?: boolean
}>()
const reason = defineModel<IssueStateReason>('reason', { default: 'completed' })
const emit = defineEmits<{ close: [reason: IssueStateReason]; reopen: [] }>()

const { t } = useT()
const label = computed(() => {
  if (props.state === 'closed')
    return props.commenting ? t('issueStateButton.commentReopen') : t('issueStateButton.reopen')
  if (reason.value === 'not_planned')
    return props.commenting
      ? t('issueStateButton.commentNotPlanned')
      : t('issueStateButton.notPlanned')
  if (reason.value === 'duplicate')
    return props.commenting
      ? t('issueStateButton.commentDuplicate')
      : t('issueStateButton.duplicate')
  return props.commenting ? t('issueStateButton.commentCompleted') : t('issueStateButton.completed')
})
const icon = computed(() => {
  if (props.state === 'closed') return 'issue'
  return reason.value === 'completed' ? 'check-circle' : 'issue-skipped'
})
const reasons = computed(() => [
  {
    id: 'completed',
    label: t('issueStateButton.reasonCompleted'),
    checked: reason.value === 'completed',
  },
  {
    id: 'not_planned',
    label: t('issueStateButton.reasonNotPlanned'),
    checked: reason.value === 'not_planned',
  },
  {
    id: 'duplicate',
    label: t('issueStateButton.reasonDuplicate'),
    checked: reason.value === 'duplicate',
  },
])
function act() {
  if (props.state === 'closed') emit('reopen')
  else emit('close', reason.value)
}
</script>

<template>
  <span :class="[styles.group, state === 'open' && styles.split]">
    <button
      type="button"
      :class="styles.button"
      :disabled="disabled"
      data-state-button
      @click="act"
    >
      <PynIcon :name="icon" :class="styles[state === 'closed' ? 'open' : reason]" />{{ label }}
    </button>
    <PynMenu
      v-if="state === 'open'"
      :class="styles.reason"
      :label="t('issueStateButton.reason')"
      :items="reasons"
      :disabled="disabled"
      align="end"
      fixed
      @select="(id) => (reason = id as IssueStateReason)"
    >
      <PynIcon name="chevron" />
    </PynMenu>
  </span>
</template>

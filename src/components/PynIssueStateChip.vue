<script setup lang="ts">
import { computed } from 'vue'
import PynIcon from './PynIcon.vue'
import styles from '../styles/PynIssueStateChip.module.scss'
import { useT } from '../state/i18n.state'
import { issueTone, issueToneLabel } from '../state/issue.state'
import type { IssueState, IssueStateReason } from '../types/issue.types'

const props = defineProps<{ state: IssueState; reason?: IssueStateReason | null }>()
const ICON = {
  open: 'issue',
  completed: 'check-circle',
  not_planned: 'issue-skipped',
  duplicate: 'issue-skipped',
  closed: 'check-circle',
} as const
const { t } = useT()
const tone = computed(() => issueTone({ state: props.state, stateReason: props.reason }))
</script>

<template>
  <span :class="[styles.chip, styles[tone]]" :data-state="tone"
    ><PynIcon :name="ICON[tone]" />{{ issueToneLabel(tone, t) }}</span
  >
</template>

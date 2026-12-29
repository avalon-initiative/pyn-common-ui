<script setup lang="ts">
import { computed } from 'vue'
import PynIcon from './PynIcon.vue'
import styles from '../styles/PynIssueTypeChip.module.scss'
import { useT } from '../state/i18n.state'
import { issueTypeIcon, issueTypeName } from '../state/issue.state'

const props = defineProps<{
  /** An `IssueType`; any other string is shown as it is. */
  type: string
}>()
const { t } = useT()
const name = computed(() => issueTypeName(props.type, t))
</script>

<template>
  <span :class="styles.chip" :data-type="type" :title="t('issueType.label', { name })">
    <PynIcon :name="issueTypeIcon(type)" />{{ name }}
  </span>
</template>

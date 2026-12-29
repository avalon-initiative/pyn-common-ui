<script setup lang="ts">
import { computed } from 'vue'
import PynIcon from './PynIcon.vue'
import PynLabelChip from './PynLabelChip.vue'
import PynMenu from './PynMenu.vue'
import PynPerson from './PynPerson.vue'
import styles from '../styles/PynIssueSide.module.scss'
import { useT } from '../state/i18n.state'
import type { Issue, IssueLabel } from '../types/issue.types'

const props = defineProps<{
  issue: Issue
  canAssign?: boolean
  /** People who may be assigned. */
  assigneeCandidates?: string[]
  assigneesBusy?: boolean
  assigneesError?: string
  canLabel?: boolean
  /** The repository's labels, offered in the label menu. */
  labels?: IssueLabel[]
  labelsBusy?: boolean
  labelsError?: string
}>()
const emit = defineEmits<{
  assign: [user: string]
  unassign: [user: string]
  addLabel: [id: number]
  removeLabel: [id: number]
}>()

const { t } = useT()
const assigned = computed(() => new Set(props.issue.assignees?.map((a) => a.user) ?? []))
const people = computed(() => {
  const all = [...new Set([...assigned.value, ...(props.assigneeCandidates ?? [])])].sort()
  if (!all.length) return [{ id: '', label: t('issueSide.nobody'), note: true }]
  return all.map((u) => ({ id: u, label: u, checked: assigned.value.has(u) }))
})
const applied = computed(() => new Set(props.issue.labels.map((l) => l.id)))
const choices = computed(() => {
  if (!props.labels?.length) return [{ id: '', label: t('issueSide.noRepoLabels'), note: true }]
  return props.labels.map((l) => ({
    id: String(l.id),
    label: l.name,
    checked: applied.value.has(l.id),
  }))
})
function toggleAssignee(user: string) {
  if (!user) return
  if (assigned.value.has(user)) emit('unassign', user)
  else emit('assign', user)
}
function toggleLabel(id: string) {
  if (!id) return
  if (applied.value.has(Number(id))) emit('removeLabel', Number(id))
  else emit('addLabel', Number(id))
}
</script>

<template>
  <div :class="styles.side">
    <section :class="styles.section" data-section="assignees">
      <div :class="styles.headingRow">
        <h2 :class="styles.heading">{{ t('issueSide.assignees') }}</h2>
        <PynMenu
          v-if="canAssign"
          :class="styles.gear"
          :label="t('issueSide.editAssignees')"
          :items="people"
          :disabled="assigneesBusy"
          align="end"
          fixed
          multi
          @select="toggleAssignee"
        >
          <PynIcon name="settings" />
        </PynMenu>
      </div>
      <ul v-if="issue.assignees?.length" :class="styles.list">
        <li v-for="a in issue.assignees" :key="a.user">
          <PynPerson :name="a.user" :identity="a" avatar size="sm" />
        </li>
      </ul>
      <p v-else :class="styles.none">{{ t('issueSide.noAssignees') }}</p>
      <p v-if="assigneesBusy" :class="styles.none" aria-live="polite">
        {{ t('issueSide.updating') }}
      </p>
      <p v-if="assigneesError" :class="styles.error" role="alert">{{ assigneesError }}</p>
    </section>
    <section :class="styles.section" data-section="labels">
      <div :class="styles.headingRow">
        <h2 :class="styles.heading">{{ t('issueSide.labels') }}</h2>
        <PynMenu
          v-if="canLabel"
          :class="styles.gear"
          :label="t('issueSide.editLabels')"
          :items="choices"
          :disabled="labelsBusy"
          align="end"
          fixed
          multi
          @select="toggleLabel"
        >
          <PynIcon name="settings" />
        </PynMenu>
      </div>
      <ul v-if="issue.labels.length" :class="styles.chips">
        <li v-for="l in issue.labels" :key="l.id">
          <PynLabelChip :name="l.name" :color="l.color" :description="l.description" />
        </li>
      </ul>
      <p v-else :class="styles.none">{{ t('issueSide.noLabels') }}</p>
      <p v-if="labelsBusy" :class="styles.none" aria-live="polite">{{ t('issueSide.updating') }}</p>
      <p v-if="labelsError" :class="styles.error" role="alert">{{ labelsError }}</p>
    </section>
  </div>
</template>

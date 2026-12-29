<script setup lang="ts">
import { computed } from 'vue'
import PynIcon from './PynIcon.vue'
import PynLabelChip from './PynLabelChip.vue'
import PynMenu from './PynMenu.vue'
import PynPerson from './PynPerson.vue'
import styles from '../styles/PynIssueSide.module.scss'
import { useT } from '../state/i18n.state'
import { percentDone } from '../state/issue.state'
import type { Issue, IssueLabel, Milestone } from '../types/issue.types'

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
  canMilestone?: boolean
  /** The repository's milestones; open ones are offered and the issue's own shows its progress. */
  milestones?: Milestone[]
  milestoneBusy?: boolean
  milestoneError?: string
}>()
const emit = defineEmits<{
  assign: [user: string]
  unassign: [user: string]
  addLabel: [id: number]
  removeLabel: [id: number]
  /** A milestone number, or null to take the issue out of its milestone. */
  setMilestone: [number: number | null]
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
const current = computed(() => props.issue.milestone)
const progress = computed(() => {
  const m = props.milestones?.find((m) => m.number === current.value?.number)
  return m ? percentDone(m.closedCount, m.openCount + m.closedCount) : null
})
const milestoneChoices = computed(() => {
  const mine = current.value
  const offered: { number: number; title: string }[] = (props.milestones ?? []).filter(
    (m) => m.state === 'open' || m.number === mine?.number,
  )
  // The issue's own is listed even when not offered, so that it can be cleared.
  if (mine && !offered.some((m) => m.number === mine.number)) offered.unshift(mine)
  if (!offered.length) return [{ id: '', label: t('issueSide.noRepoMilestones'), note: true }]
  return offered.map((m) => ({
    id: String(m.number),
    label: m.title,
    checked: m.number === current.value?.number,
  }))
})
function toggleMilestone(id: string) {
  if (!id) return
  emit('setMilestone', Number(id) === current.value?.number ? null : Number(id))
}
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
    <section
      v-if="current || canMilestone || milestones"
      :class="styles.section"
      data-section="milestone"
    >
      <div :class="styles.headingRow">
        <h2 :class="styles.heading">{{ t('issueSide.milestone') }}</h2>
        <PynMenu
          v-if="canMilestone"
          :class="styles.gear"
          :label="t('issueSide.editMilestone')"
          :items="milestoneChoices"
          :disabled="milestoneBusy"
          align="end"
          fixed
          @select="toggleMilestone"
        >
          <PynIcon name="settings" />
        </PynMenu>
      </div>
      <template v-if="current">
        <template v-if="progress !== null">
          <span :class="styles.track" aria-hidden="true"
            ><span :class="styles.fill" :style="{ width: `${progress}%` }"
          /></span>
          <span :class="styles.hidden">{{
            t('issueSide.milestoneProgress', { percent: progress })
          }}</span>
        </template>
        <a v-if="current.href" :href="current.href" :class="styles.milestone">{{
          current.title
        }}</a>
        <span v-else :class="styles.milestone">{{ current.title }}</span>
      </template>
      <p v-else :class="styles.none">{{ t('issueSide.noMilestone') }}</p>
      <p v-if="milestoneBusy" :class="styles.none" aria-live="polite">
        {{ t('issueSide.updating') }}
      </p>
      <p v-if="milestoneError" :class="styles.error" role="alert">{{ milestoneError }}</p>
    </section>
  </div>
</template>

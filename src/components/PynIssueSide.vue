<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import PynConfirmDialog from './PynConfirmDialog.vue'
import PynIcon from './PynIcon.vue'
import PynLabelChip from './PynLabelChip.vue'
import PynMenu from './PynMenu.vue'
import PynPerson from './PynPerson.vue'
import PynTeamChip from './PynTeamChip.vue'
import styles from '../styles/PynIssueSide.module.scss'
import { useT } from '../state/i18n.state'
import {
  isInternal,
  issueTypeName,
  milestoneEntry,
  milestoneKey,
  milestonePick,
  percentDone,
} from '../state/issue.state'
import type { Issue, IssueLabel, IssueTeam, Milestone, MilestoneRef } from '../types/issue.types'
import type { PublicIdentity } from '../types/profile.types'

const props = defineProps<{
  issue: Issue
  /** The issue's repository. */
  owner?: string
  name?: string
  canAssign?: boolean
  /** Accounts that may be assigned. */
  assigneeCandidates?: (string | PublicIdentity)[]
  /** Teams that may be assigned; offered in the assignee menu beside people. */
  teamCandidates?: IssueTeam[]
  /** The app searches: emits `searchAssignees` and `assigneeCandidates` holds the matches. */
  assigneeSearchable?: boolean
  assigneeSearchBusy?: boolean
  assigneeSearchError?: string
  /** Offers making the issue team only or visible to everyone. */
  canSetInternal?: boolean
  internalBusy?: boolean
  internalError?: string
  assigneesBusy?: boolean
  assigneesError?: string
  canLabel?: boolean
  /** The repository's labels, offered in the label menu. */
  labels?: IssueLabel[]
  labelsBusy?: boolean
  labelsError?: string
  canMilestone?: boolean
  /** The repository's and organization's milestones: open ones are offered, the issue's own shows progress. */
  milestones?: Milestone[]
  milestoneBusy?: boolean
  milestoneError?: string
  /** Types offered in a type section, which emits `setType`; omitted hides it. */
  types?: readonly string[]
  /** The signed-in account; offers "Assign yourself" while no one is assigned. */
  viewer?: string
}>()
const emit = defineEmits<{
  assign: [user: string]
  unassign: [user: string]
  assignTeam: [slug: string]
  unassignTeam: [slug: string]
  addLabel: [id: number]
  removeLabel: [id: number]
  /** A milestone number, or null to take the issue out; `scope` only for an organization's. */
  setMilestone: [number: number | null, scope?: 'organization']
  /** The trimmed text, after a pause in typing; empty restores the unfiltered list. */
  searchAssignees: [query: string]
  setInternal: [internal: boolean]
  setType: [type: string]
}>()

const { t } = useT()
const assigned = computed(() => new Set(props.issue.assignees?.map((a) => a.user) ?? []))
const query = ref('')
const accounts = computed(() => {
  const all = new Map<string, PublicIdentity>()
  for (const c of [...(props.assigneeCandidates ?? []), ...(props.issue.assignees ?? [])]) {
    const a = typeof c === 'string' ? { user: c } : c
    if (!all.get(a.user)?.display_name) all.set(a.user, a)
  }
  return [...all.values()].sort((a, b) => (a.user < b.user ? -1 : 1))
})
// Matches arrive filtered when the app searches; the assigned are always filtered here.
const matches = computed(() => {
  const q = query.value.trim().toLowerCase()
  if (!q) return accounts.value
  const searched = new Set(
    props.assigneeSearchable
      ? props.assigneeCandidates?.map((c) => (typeof c === 'string' ? c : c.user))
      : [],
  )
  return accounts.value.filter(
    (a) =>
      searched.has(a.user) || [a.user, a.display_name].some((n) => n?.toLowerCase().includes(q)),
  )
})
const people = computed(() =>
  matches.value.map((a) => ({
    id: a.user,
    label: a.display_name ? `${a.user} · ${a.display_name}` : a.user,
    checked: assigned.value.has(a.user),
  })),
)
const assignedTeams = computed(
  () => new Set(props.issue.teamAssignees?.map((team) => team.slug) ?? []),
)
const teams = computed(() => {
  const all = new Map<string, IssueTeam>()
  for (const team of [...(props.teamCandidates ?? []), ...(props.issue.teamAssignees ?? [])])
    if (!all.has(team.slug)) all.set(team.slug, team)
  const q = query.value.trim().toLowerCase()
  return [...all.values()]
    .filter((team) => !q || [team.slug, team.name].some((n) => n.toLowerCase().includes(q)))
    .sort((a, b) => (a.slug < b.slug ? -1 : 1))
})
const offersTeams = computed(
  () => !!(props.teamCandidates?.length || props.issue.teamAssignees?.length),
)
// Team ids are prefixed: a slug may equal an account name, which holds no colon.
const TEAM = 'team:'
const choicesToAssign = computed(() => {
  if (!teams.value.length) return people.value
  return [
    { id: 'heading:teams', label: t('issueSide.teams'), heading: true },
    ...teams.value.map((team) => ({
      id: TEAM + team.slug,
      label: t('issueSide.teamEntry', { name: team.name, slug: team.slug }),
      mark: 'users',
      checked: assignedTeams.value.has(team.slug),
    })),
    ...(people.value.length
      ? [{ id: 'heading:people', label: t('issueSide.people'), heading: true }, ...people.value]
      : []),
  ]
})
const found = computed(() => people.value.length + teams.value.length)
const listed = computed(() => {
  const count = t('issueSide.listed', people.value.length)
  if (!teams.value.length) return count
  return t('issueSide.listedWithTeams', {
    teams: t('issueSide.teamsListed', teams.value.length),
    people: count,
  })
})
const searchStatus = computed(() => {
  if (props.assigneeSearchBusy) return t('issueSide.searching')
  if (props.assigneeSearchError) return ''
  if (found.value) return listed.value
  return query.value.trim() ? t('issueSide.noMatches') : t('issueSide.nobody')
})

const SEARCH_DEBOUNCE_MS = 250
let timer: ReturnType<typeof setTimeout> | undefined
let sent = ''
function search(q: string) {
  sent = q
  emit('searchAssignees', q)
}
function onQuery() {
  if (!props.assigneeSearchable) return
  clearTimeout(timer)
  timer = setTimeout(() => search(query.value.trim()), SEARCH_DEBOUNCE_MS)
}
function onMenu(open: boolean) {
  if (open) return
  clearTimeout(timer)
  query.value = ''
  if (props.assigneeSearchable && sent) search('')
}
onBeforeUnmount(() => clearTimeout(timer))

const confirming = ref(false)
watch(
  [() => props.owner, () => props.name, () => props.issue.number, () => props.canSetInternal],
  () => (confirming.value = false),
)
function toggleInternal() {
  if (isInternal(props.issue)) confirming.value = true
  else emit('setInternal', true)
}
function makePublic() {
  confirming.value = false
  emit('setInternal', false)
}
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
const keyOf = (m: MilestoneRef) => milestoneKey(m.number, m.scope)
const currentKey = computed(() => (current.value ? keyOf(current.value) : ''))
const progress = computed(() => {
  const m = props.milestones?.find((m) => keyOf(m) === currentKey.value)
  return m ? percentDone(m.closedCount, m.openCount + m.closedCount) : null
})
const milestoneChoices = computed(() => {
  const mine = current.value
  const offered: MilestoneRef[] = (props.milestones ?? []).filter(
    (m) => m.state === 'open' || keyOf(m) === currentKey.value,
  )
  // The issue's own is listed even when not offered, so that it can be cleared.
  if (mine && !offered.some((m) => keyOf(m) === currentKey.value)) offered.unshift(mine)
  if (!offered.length) return [{ id: '', label: t('issueSide.noRepoMilestones'), note: true }]
  return offered.map((m) => ({
    id: keyOf(m),
    label: milestoneEntry(m, t),
    checked: keyOf(m) === currentKey.value,
  }))
})
function toggleMilestone(id: string) {
  if (!id) return
  if (id === currentKey.value) emit('setMilestone', null)
  else {
    const [number, scope] = milestonePick(id)
    if (scope) emit('setMilestone', number, scope)
    else emit('setMilestone', number)
  }
}
const typeChoices = computed(() =>
  (props.types ?? []).map((v) => ({
    id: v,
    label: issueTypeName(v, t),
    checked: v === props.issue.type,
  })),
)
function toggleAssignee(user: string) {
  if (!user) return
  if (user.startsWith(TEAM)) {
    const slug = user.slice(TEAM.length)
    if (assignedTeams.value.has(slug)) emit('unassignTeam', slug)
    else emit('assignTeam', slug)
    return
  }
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
          :items="choicesToAssign"
          :disabled="assigneesBusy"
          align="end"
          fixed
          multi
          dialog
          @select="toggleAssignee"
          @toggle="onMenu"
        >
          <PynIcon name="settings" />
          <template #header>
            <div :class="styles.search">
              <input
                v-model="query"
                type="search"
                maxlength="64"
                autocomplete="off"
                :class="styles.input"
                :placeholder="
                  offersTeams
                    ? t('issueSide.searchTeamsPlaceholder')
                    : t('issueSide.searchPlaceholder')
                "
                :aria-label="
                  offersTeams ? t('issueSide.searchTeamsLabel') : t('issueSide.searchLabel')
                "
                @input="onQuery"
              />
              <p :class="found && !assigneeSearchBusy ? styles.hidden : styles.note" role="status">
                {{ searchStatus }}
              </p>
              <p v-if="assigneeSearchError" :class="styles.error" role="alert">
                {{ assigneeSearchError }}
              </p>
            </div>
          </template>
        </PynMenu>
      </div>
      <ul v-if="issue.assignees?.length" :class="styles.list">
        <li v-for="a in issue.assignees" :key="a.user">
          <PynPerson :name="a.user" :identity="a" avatar size="sm" />
        </li>
      </ul>
      <ul
        v-if="issue.teamAssignees?.length"
        :class="styles.teams"
        :aria-label="t('issueSide.assignedTeams')"
        data-team-assignees
      >
        <li v-for="team in issue.teamAssignees" :key="team.slug">
          <PynTeamChip :name="team.name" :href="team.href" />
        </li>
      </ul>
      <p v-if="!issue.assignees?.length && !issue.teamAssignees?.length" :class="styles.none">
        <template v-if="canAssign && viewer">
          {{ t('issueSide.noOne') }} ·
          <button
            type="button"
            :class="styles.link"
            :disabled="assigneesBusy"
            data-assign-yourself
            @click="emit('assign', viewer)"
          >
            {{ t('issueSide.assignYourself') }}
          </button>
        </template>
        <template v-else>{{ t('issueSide.noAssignees') }}</template>
      </p>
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
    <section v-if="types?.length" :class="styles.section" data-section="type">
      <div :class="styles.headingRow">
        <h2 :class="styles.heading">{{ t('issueSide.type') }}</h2>
        <PynMenu
          :class="styles.gear"
          :label="t('issueSide.editType')"
          :items="typeChoices"
          align="end"
          fixed
          @select="emit('setType', $event)"
        >
          <PynIcon name="settings" />
        </PynMenu>
      </div>
      <p :class="styles.current">{{ issueTypeName(issue.type ?? 'issue', t) }}</p>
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
        <span v-if="current.scope === 'organization'" :class="styles.scope" data-milestone-scope>{{
          t('milestoneScope.organization')
        }}</span>
      </template>
      <p v-else :class="styles.none">{{ t('issueSide.noMilestone') }}</p>
      <p v-if="milestoneBusy" :class="styles.none" aria-live="polite">
        {{ t('issueSide.updating') }}
      </p>
      <p v-if="milestoneError" :class="styles.error" role="alert">{{ milestoneError }}</p>
    </section>
    <section v-if="canSetInternal" :class="styles.section" data-section="visibility">
      <h2 :class="styles.heading">{{ t('issueSide.visibility') }}</h2>
      <p :class="styles.current">
        <PynIcon :name="isInternal(issue) ? 'lock' : 'eye'" />{{
          isInternal(issue) ? t('issueSide.teamOnly') : t('issueSide.everyone')
        }}
      </p>
      <button
        type="button"
        :class="styles.action"
        :disabled="internalBusy"
        data-set-internal
        @click="toggleInternal"
      >
        {{ isInternal(issue) ? t('issueSide.makePublic') : t('issueSide.makeInternal') }}
      </button>
      <p v-if="internalBusy" :class="styles.none" aria-live="polite">
        {{ t('issueSide.updating') }}
      </p>
      <p v-if="internalError" :class="styles.error" role="alert">{{ internalError }}</p>
      <PynConfirmDialog
        :open="confirming"
        :title="t('issueSide.confirm.title')"
        :confirm-label="t('issueSide.confirm.action')"
        :cancel-label="t('issueSide.confirm.cancel')"
        danger
        @confirm="makePublic"
        @close="confirming = false"
      >
        {{ t('issueSide.confirm.body') }}
      </PynConfirmDialog>
    </section>
    <slot name="boards" />
  </div>
</template>

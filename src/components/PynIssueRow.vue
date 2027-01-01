<script setup lang="ts">
import { computed } from 'vue'
import I18nT from './PynI18nT.vue'
import PynAvatar from './PynAvatar.vue'
import PynIcon from './PynIcon.vue'
import PynIssueTypeChip from './PynIssueTypeChip.vue'
import PynLabelChip from './PynLabelChip.vue'
import PynPerson from './PynPerson.vue'
import PynTeamChip from './PynTeamChip.vue'
import styles from '../styles/PynIssueRow.module.scss'
import { useT } from '../state/i18n.state'
import {
  epicToneLabel,
  isInternal,
  issueTone,
  issueToneLabel,
  issueWhen,
} from '../state/issue.state'
import { formatAgo } from '../utils/ago'
import type { WorkRepo } from '../types/dashboard.types'
import type { IssueListKind, IssueSummary, MilestoneRef } from '../types/issue.types'

const props = withDefaults(
  defineProps<{
    issue: IssueSummary
    /** The repository, for a list across repositories. */
    repo?: WorkRepo
    /** Labels and the milestone are buttons that filter the list. */
    filterable?: boolean
    /** Wording of the state read to screen readers. */
    kind?: IssueListKind
    now?: Date
  }>(),
  { filterable: true, kind: 'issue' },
)
const emit = defineEmits<{
  selectLabel: [id: number]
  selectMilestone: [number: number, scope?: 'organization']
}>()

const MAX_ASSIGNEES = 3
const MAX_TEAMS = 2
const ICON = {
  open: 'issue',
  completed: 'check-circle',
  not_planned: 'issue-skipped',
  duplicate: 'issue-skipped',
  closed: 'check-circle',
} as const
const { t } = useT()
const filterName = (m: MilestoneRef) =>
  m.scope === 'organization'
    ? // The name holds the visible text, the title and then its mark.
      t('issueList.filterByOrganizationMilestone', {
        title: m.title,
        scope: t('milestoneScope.organization'),
      })
    : t('issueList.filterByMilestone', { title: m.title })
function selectMilestone({ number, scope }: MilestoneRef) {
  if (scope === 'organization') emit('selectMilestone', number, scope)
  else emit('selectMilestone', number)
}
const comments = (n: number) => t('issueList.comments', n)
const assigned = computed(() =>
  t('issueList.assignedTo', { names: (props.issue.assignees ?? []).map((a) => a.user).join(', ') }),
)
const teams = computed(() => props.issue.teamAssignees ?? [])
const assignedTeams = computed(() =>
  t('issueList.assignedTeams', { names: teams.value.map((team) => team.name).join(', ') }),
)
</script>

<template>
  <li :class="styles.row" :data-state="issueTone(issue)" data-issue>
    <PynIcon :name="ICON[issueTone(issue)]" :class="[styles.icon, styles[issueTone(issue)]]" />
    <span :class="styles.hidden">{{
      (kind === 'epic' ? epicToneLabel : issueToneLabel)(issueTone(issue), t)
    }}</span>
    <div :class="styles.main">
      <a v-if="issue.href" :href="issue.href" :class="styles.title">{{ issue.title }}</a>
      <span v-else :class="styles.title">{{ issue.title }}</span>
      <PynIssueTypeChip v-if="issue.type" :type="issue.type" />
      <span
        v-if="isInternal(issue)"
        :class="styles.internal"
        :title="t('issueList.internalHint')"
        data-internal
        >{{ t('issueList.internal') }}</span
      >
      <component
        :is="filterable ? 'button' : 'span'"
        v-for="l in issue.labels"
        :key="l.id"
        :type="filterable ? 'button' : undefined"
        :class="styles.labelButton"
        :aria-label="filterable ? t('issueList.filterByLabel', { name: l.name }) : undefined"
        @click="filterable && emit('selectLabel', l.id)"
      >
        <PynLabelChip :name="l.name" :color="l.color" :description="l.description" />
      </component>
      <component
        :is="filterable ? 'button' : 'span'"
        v-if="issue.milestone"
        :type="filterable ? 'button' : undefined"
        :class="[styles.milestone, filterable && styles.clickable]"
        :aria-label="filterable ? filterName(issue.milestone) : undefined"
        data-milestone
        @click="filterable && selectMilestone(issue.milestone)"
      >
        <PynIcon name="milestone" />{{ issue.milestone.title }}
        <span
          v-if="issue.milestone.scope === 'organization'"
          :class="styles.scope"
          data-milestone-scope
          >{{ t('milestoneScope.organization') }}</span
        >
      </component>
      <p :class="styles.meta">
        <a v-if="repo" :href="repo.href" :class="styles.repo">{{ repo.label }}</a>
        {{ ' ' }}
        <I18nT keypath="issueList.meta">
          <template #number>#{{ issue.number }}</template>
          <template #when>{{
            issueWhen(
              issueTone(issue),
              formatAgo(
                (issue.state === 'closed' && issue.closedAt) || issue.createdAt,
                now ?? new Date(),
              ),
              t,
            )
          }}</template>
          <template #author>
            <PynPerson :name="issue.author.user" :identity="issue.author" :avatar="false" />
          </template>
        </I18nT>
      </p>
    </div>
    <span v-if="teams.length" :class="styles.teams" :title="assignedTeams" data-team-assignees>
      <PynTeamChip
        v-for="team in teams.slice(0, MAX_TEAMS)"
        :key="team.slug"
        :name="team.name"
        aria-hidden="true"
      />
      <span v-if="teams.length > MAX_TEAMS" :class="styles.more" aria-hidden="true"
        >+{{ teams.length - MAX_TEAMS }}</span
      >
      <span :class="styles.hidden">{{ assignedTeams }}</span>
    </span>
    <span v-if="issue.assignees?.length" :class="styles.assignees" :title="assigned" data-assignees>
      <PynAvatar
        v-for="a in issue.assignees.slice(0, MAX_ASSIGNEES)"
        :key="a.user"
        :username="a.user"
        :name="a.display_name"
        :src="a.avatar_url"
        size="sm"
        aria-hidden="true"
      />
      <span v-if="issue.assignees.length > MAX_ASSIGNEES" :class="styles.more" aria-hidden="true"
        >+{{ issue.assignees.length - MAX_ASSIGNEES }}</span
      >
      <span :class="styles.hidden">{{ assigned }}</span>
    </span>
    <span v-if="issue.commentCount" :class="styles.comments" :title="comments(issue.commentCount)">
      <PynIcon name="comment" />{{ issue.commentCount }}
      <span :class="styles.hidden">{{ comments(issue.commentCount) }}</span>
    </span>
  </li>
</template>

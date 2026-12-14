<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { computed } from 'vue'
import PynActivity from './PynActivity.vue'
import PynCommitActivity from './PynCommitActivity.vue'
import PynContributors from './PynContributors.vue'
import PynLoading from './PynLoading.vue'
import PynLockedFiles from './PynLockedFiles.vue'
import PynRepoDetails from './PynRepoDetails.vue'
import PynUsageMeter from './PynUsageMeter.vue'
import PynViewError from './PynViewError.vue'
import styles from '../styles/PynRepoInsights.module.scss'
import { INSIGHT_WEEKS, commitContributors, commitsPerWeek } from '../state/insights.state'
import { lockLimitSource } from '../state/lock-limit.state'
import { ACTIVITY_LIMIT } from '../state/tree.state'
import { formatBytes } from '../utils/bytes'
import { pluralWord, pluralize } from '../utils/plural'
import type { Commit } from '../types/commit.types'
import type { RepoInfo } from '../types/repo.types'
import type { RepoSummary } from '../types/tree.types'
import type { RepoUsage } from '../types/usage.types'

const props = withDefaults(
  defineProps<{
    repo: RepoInfo
    /** Counts, live locks and recent activity; omitted or null reads as loading. */
    summary?: RepoSummary | null
    summaryError?: string
    /** Default-branch commits since `commitActivitySince(now)`; omitted or null reads as loading. */
    commits?: Commit[] | null
    commitsError?: string
    commitsTruncated?: boolean
    /** The Storage panel shows only with `usage` or `usageError`. */
    usage?: RepoUsage | null
    usageError?: string
    me?: string
    now?: Date
    /** Most locks listed; the rest are behind View all. */
    locksMax?: number
    /** Most activity entries listed, never more than `ACTIVITY_LIMIT`. */
    activityMax?: number
    /** Where Recent activity's "View all" links to. */
    activityHref?: string
  }>(),
  { locksMax: 5, activityMax: ACTIVITY_LIMIT },
)

const stored = computed(() => (props.usage ? props.usage.stored_bytes + props.usage.lfs_bytes : 0))
/** Headline numbers; each appears once its data has loaded. */
const totals = computed(() => {
  const list: { key: string; value: string; label: string }[] = []
  const { commits, summary, usage } = props
  if (commits && !props.commitsError) {
    const now = props.now ?? new Date()
    const made = commitsPerWeek(commits, now).reduce((sum, w) => sum + w.count, 0)
    const authors = commitContributors(commits, now).length
    const more = props.commitsTruncated ? '+' : ''
    const window = `in ${pluralize(INSIGHT_WEEKS, 'week')}`
    list.push(
      { key: 'commits', value: `${made}${more}`, label: `${pluralWord(made, 'commit')} ${window}` },
      {
        key: 'authors',
        value: `${authors}${more}`,
        label: `${pluralWord(authors, 'contributor')} ${window}`,
      },
    )
  }
  if (summary && !props.summaryError) {
    const locks = summary.locks.length
    list.push(
      { key: 'files', value: `${summary.files}`, label: pluralWord(summary.files, 'file') },
      { key: 'locks', value: `${locks}`, label: `active ${pluralWord(locks, 'lock')}` },
    )
  }
  if (usage && !props.usageError) {
    list.push({ key: 'stored', value: formatBytes(stored.value), label: 'stored' })
  }
  return list
})
</script>

<template>
  <div :class="styles.insights">
    <ul v-if="totals.length" :class="styles.totals" aria-label="Repository totals">
      <li v-for="t in totals" :key="t.key" :class="styles.total" :data-total-of="t.key">
        <strong :class="styles.value">{{ t.value }}</strong>
        <span :class="styles.label">{{ t.label }}</span>
      </li>
    </ul>
    <div :class="styles.panels">
      <div :class="[styles.panel, styles.chart]">
        <PynViewError v-if="commitsError">{{ commitsError }}</PynViewError>
        <PynCommitActivity
          v-else-if="commits"
          :commits="commits"
          :now="now"
          :branch="summary?.default_branch"
          :truncated="commitsTruncated"
        />
        <PynLoading v-else label="Loading commits" variant="block" />
      </div>
      <div v-if="commits && !commitsError" :class="styles.panel">
        <PynContributors
          :commits="commits"
          :now="now"
          :max="5"
          :truncated="commitsTruncated"
          title="Commits by contributor"
        />
      </div>
      <div v-if="summaryError" :class="styles.panel">
        <PynViewError>{{ summaryError }}</PynViewError>
      </div>
      <template v-else-if="summary">
        <div :class="styles.panel">
          <PynLockedFiles
            :locks="summary.locks"
            :owner="repo.owner"
            :name="repo.name"
            :me="me"
            :now="now"
            :max="locksMax"
          />
        </div>
        <div :class="styles.panel">
          <PynActivity
            :entries="summary.activity"
            :max="activityMax"
            :href="activityHref"
            :now="now"
          />
        </div>
      </template>
      <div v-else :class="styles.panel">
        <PynLoading label="Loading locks and activity" variant="block" />
      </div>
      <div
        v-if="usage || usageError || (summary && !summaryError)"
        :class="styles.stack"
        data-stack
      >
        <div v-if="usage || usageError" :class="styles.panel" data-storage>
          <h2 :class="styles.title">Storage</h2>
          <PynViewError v-if="usageError">{{ usageError }}</PynViewError>
          <template v-else-if="usage">
            <PynUsageMeter
              label="Stored"
              unit="bytes"
              :used="stored"
              :limit="usage.storage_cap"
              :detail="`Content ${formatBytes(usage.stored_bytes)} · LFS ${formatBytes(usage.lfs_bytes)}`"
            />
            <p :class="styles.note">
              {{ pluralize(usage.revisions, 'revision') }} of
              {{ pluralize(usage.files, 'file') }}
            </p>
          </template>
        </div>
        <div v-if="summary && !summaryError" :class="styles.panel">
          <PynRepoDetails
            heading
            :owner="repo.owner"
            :visibility="repo.visibility"
            :lease-hours="repo.lease_hours"
            :max-lease-hours="repo.max_lease_hours"
            :max-locks="repo.max_locks_per_user"
            :max-locks-source="
              repo.max_locks_per_user === undefined ? undefined : lockLimitSource(repo)
            "
            :created-at="repo.created_at"
            :updated-at="summary.updated_at"
            :files="summary.files"
            :exclusive-files="summary.exclusive_files"
            :shared-files="summary.shared_files"
            :now="now"
          />
        </div>
      </div>
    </div>
  </div>
</template>

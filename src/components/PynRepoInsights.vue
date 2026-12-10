<script setup lang="ts">
import PynActivity from './PynActivity.vue'
import PynCommitActivity from './PynCommitActivity.vue'
import PynContributors from './PynContributors.vue'
import PynLoading from './PynLoading.vue'
import PynLockedFiles from './PynLockedFiles.vue'
import PynPageColumns from './PynPageColumns.vue'
import PynRepoAbout from './PynRepoAbout.vue'
import PynRepoAboutDialog from './PynRepoAboutDialog.vue'
import PynRepoDetails from './PynRepoDetails.vue'
import PynUsageMeter from './PynUsageMeter.vue'
import PynViewError from './PynViewError.vue'
import styles from '../styles/PynRepoInsights.module.scss'
import { lockLimitSource } from '../state/lock-limit.state'
import { formatBytes } from '../utils/bytes'
import { pluralize } from '../utils/plural'
import type { Commit } from '../types/commit.types'
import type { LanguageBytes, RepoAboutValue, RepoInfo, RepoLink } from '../types/repo.types'
import type { RepoSummary } from '../types/tree.types'
import type { RepoUsage } from '../types/usage.types'

withDefaults(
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
    /** Most activity entries listed. */
    activityMax?: number
    /** Where Recent activity's "View all" links to. */
    activityHref?: string
    /** About block; shown when given. `canEdit` adds the edit dialog. */
    about?: {
      description?: string | null
      links?: RepoLink[]
      topics?: string[]
      stars?: number
      watching?: number
      forks?: number
      languages?: LanguageBytes[]
      canEdit?: boolean
    }
    aboutBusy?: boolean
    aboutError?: string
  }>(),
  { locksMax: 10, activityMax: 10 },
)

const emit = defineEmits<{
  aboutSave: [value: RepoAboutValue]
  aboutCancel: []
}>()
/** Whether the About edit dialog is open; the pencil opens it, Cancel closes it, the app closes it after a save. */
const aboutEditing = defineModel<boolean>('aboutEditing', { default: false })

function cancelAbout() {
  aboutEditing.value = false
  emit('aboutCancel')
}
</script>

<template>
  <PynPageColumns :sticky="false" side-label="Repository details">
    <div :class="styles.main">
      <div :class="styles.panel">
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
      <div v-if="(commits && !commitsError) || usage || usageError" :class="styles.pair" data-pair>
        <div v-if="commits && !commitsError" :class="styles.panel">
          <PynContributors :commits="commits" :now="now" />
        </div>
        <div v-if="usage || usageError" :class="styles.panel" data-storage>
          <h2 :class="styles.title">Storage</h2>
          <PynViewError v-if="usageError">{{ usageError }}</PynViewError>
          <template v-else-if="usage">
            <PynUsageMeter
              label="Stored"
              unit="bytes"
              :used="usage.stored_bytes + usage.lfs_bytes"
              :limit="usage.storage_cap"
              :detail="`Content ${formatBytes(usage.stored_bytes)} · LFS ${formatBytes(usage.lfs_bytes)}`"
            />
            <p :class="styles.note">
              {{ pluralize(usage.revisions, 'revision') }} of
              {{ pluralize(usage.files, 'file') }}
            </p>
          </template>
        </div>
      </div>
      <PynViewError v-if="summaryError">{{ summaryError }}</PynViewError>
      <div v-else-if="summary" :class="styles.pair">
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
      </div>
      <PynLoading v-else label="Loading locks and activity" variant="block" />
    </div>
    <template #side>
      <PynRepoAbout v-if="about" v-bind="about" @edit="aboutEditing = true" />
      <PynRepoDetails
        v-if="summary"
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
    </template>
    <PynRepoAboutDialog
      v-if="about?.canEdit"
      :open="aboutEditing"
      :description="about.description"
      :topics="about.topics"
      :links="about.links"
      :busy="aboutBusy"
      :error="aboutError"
      @save="emit('aboutSave', $event)"
      @cancel="cancelAbout"
    />
  </PynPageColumns>
</template>

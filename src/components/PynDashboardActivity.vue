<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import PynPerson from './PynPerson.vue'
import { computed, ref } from 'vue'
import PynLoadMore from './PynLoadMore.vue'
import PynAvatar from './PynAvatar.vue'
import PynDashboardPanel from './PynDashboardPanel.vue'
import PynEmptyState from './PynEmptyState.vue'
import rows from '../styles/PynDashboardRows.module.scss'
import { filterActivity } from '../state/dashboard-panels.state'
import { blobPath } from '../state/blob.state'
import { repoPath, repoSlug, splitAuditIds } from '../state/repo.state'
import { activityAction, activityDetail, groupCheckins } from '../state/tree.state'
import { formatDateTime } from '../utils/datetime'
import { formatAgo } from '../utils/ago'
import type { RecentActivity } from '../types/dashboard.types'

const props = defineProps<{
  /** Newest first. */
  entries: RecentActivity[]
  now?: Date
  viewAllHref?: string
  /** Rows shown; omitted shows every entry. */
  max?: number
  loading?: boolean
  error?: string
  /** Shows Load more, which emits `more`; the app fetches with the page's `next_before`. */
  hasMore?: boolean
  /** A further page is loading. */
  busy?: boolean
}>()
const emit = defineEmits<{ retry: []; viewAll: [event: MouseEvent]; more: [] }>()

const query = ref('')
const matches = computed(() => filterActivity(props.entries, query.value))
const shown = computed(() => groupCheckins(matches.value).slice(0, props.max))
</script>

<template>
  <PynDashboardPanel
    v-model:query="query"
    heading="Recent Repository Activity"
    :view-all-href="viewAllHref"
    filterable
    filter-label="Filter activity"
    :loading="loading"
    :error="error"
    retryable
    @retry="emit('retry')"
    @view-all="emit('viewAll', $event)"
  >
    <ul v-if="shown.length">
      <li
        v-for="{ entry: e, revisions } in shown"
        :key="`${repoSlug(e)}:${e.id}`"
        :class="rows.row"
        data-activity
      >
        <PynAvatar
          v-if="e.actor"
          :username="e.actor_current || e.actor"
          :name="e.actor_public?.display_name"
          :src="e.actor_public?.avatar_url"
          size="sm"
        />
        <span :class="rows.body">
          <span>
            <template v-if="e.actor"
              ><strong
                ><PynPerson
                  :name="e.actor"
                  :current="e.actor_current"
                  :identity="e.actor_public"
                  :avatar="false"
              /></strong>
            </template>
            {{ activityAction(e) }}
            <a v-if="e.path" :href="blobPath(e, e.path)" :class="rows.title">{{ e.path }}</a>
            <span v-else-if="activityDetail(e)" :class="rows.detail"
              ><template v-for="(part, i) in splitAuditIds(activityDetail(e))" :key="i"
                ><a
                  v-if="part.id"
                  :href="repoPath(e, `commit/${part.id}`)"
                  :class="rows.commit"
                  :title="part.id"
                  :aria-label="`Commit ${part.text}`"
                  >{{ part.text }}</a
                ><template v-else>{{ part.text }}</template></template
              ></span
            >
            <span v-if="revisions > 1"> ({{ revisions }} revisions)</span>
          </span>
          <span :class="rows.meta">
            <a :href="repoPath(e)" :class="rows.repo">{{ repoSlug(e) }}</a> ·
            <template v-if="e.acting_admin"
              >acting admin <PynPerson :name="e.acting_admin" /> ·
            </template>
            <time :datetime="e.at" :title="formatDateTime(e.at)">{{
              formatAgo(e.at, now ?? new Date())
            }}</time>
          </span>
        </span>
      </li>
    </ul>
    <PynLoadMore
      v-if="hasMore && shown.length && !query.trim()"
      :busy="busy"
      @more="emit('more')"
    />
    <PynEmptyState
      v-if="!shown.length"
      compact
      :heading-level="3"
      :title="query.trim() ? 'No matching activity' : 'No activity yet'"
      :description="query.trim() ? undefined : 'Checkouts, check-ins and releases show up here.'"
    />
  </PynDashboardPanel>
</template>

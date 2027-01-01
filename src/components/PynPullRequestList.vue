<script setup lang="ts">
import PynFilterList from './PynFilterList.vue'
import PynIcon from './PynIcon.vue'
import PynPullRequestRow from './PynPullRequestRow.vue'
import PynSubNav from './PynSubNav.vue'
import styles from '../styles/PynPullRequestList.module.scss'
import { useT } from '../state/i18n.state'
import { pullStateLabel } from '../state/pull-request.state'
import type { FilterListControl } from '../types/filter-list.types'
import type { PullRequestSummary } from '../types/pull-request.types'
import type { NavGroup } from '../types/shell.types'

withDefaults(
  defineProps<{
    /** The rows of the current page. */
    pulls: PullRequestSummary[]
    /** Rows across every page for the shown status and search. */
    count: number
    counts: { open: number; closed: number }
    status?: 'open' | 'closed'
    controls?: FilterListControl[]
    page?: number
    pageSize?: number
    loading?: boolean
    error?: string
    /** Treat an empty list as the result of a search or filter. */
    filtered?: boolean
    now?: Date
    /** Left sub-nav groups; omitted shows the list alone. */
    navGroups?: NavGroup[]
    navCurrent?: string
    /** Link of the New pull request button; omitted hides it. */
    newHref?: string
  }>(),
  { status: 'open', navCurrent: '' },
)
const query = defineModel<string>('query', { default: '' })
const emit = defineEmits<{
  'update:status': [status: 'open' | 'closed']
  control: [id: string, value: string]
  'update:page': [page: number]
}>()

const { t } = useT()
</script>

<template>
  <div :class="[styles.page, navGroups && styles.withNav]">
    <PynSubNav
      v-if="navGroups"
      :groups="navGroups"
      :current="navCurrent"
      :label="t('pullRequestList.views')"
    />
    <PynFilterList
      v-model:query="query"
      bar="inside"
      :noun="t('pullRequestList.noun')"
      :search-label="t('pullRequestList.searchLabel')"
      :placeholder="t('pullRequestList.searchPlaceholder')"
      :label="t('pullRequestList.label')"
      :count="count"
      :controls="controls"
      :page="page"
      :page-size="pageSize"
      :loading="loading"
      :error="error"
      :filtered="filtered"
      :empty-title="t('pullRequestList.empty.title')"
      :empty-description="t('pullRequestList.empty.description')"
      @control="(id, v) => emit('control', id, v)"
      @update:page="emit('update:page', $event)"
    >
      <template #tabs>
        <div :class="styles.tabs" role="group" :aria-label="t('pullRequestList.status')">
          <button
            v-for="s in ['open', 'closed'] as const"
            :key="s"
            type="button"
            :class="styles.tab"
            :aria-pressed="status === s"
            :data-status-tab="s"
            @click="emit('update:status', s)"
          >
            <PynIcon :name="s === 'open' ? 'pull-request' : 'check'" />{{ pullStateLabel(s, t) }}
            <span :class="styles.pill">{{ counts[s] }}</span>
          </button>
        </div>
      </template>
      <template v-if="newHref" #actions>
        <a :href="newHref" :class="styles.new">{{ t('pullRequestList.new') }}</a>
      </template>
      <PynPullRequestRow v-for="p in pulls" :key="p.number" :pull="p" :now="now" />
    </PynFilterList>
  </div>
</template>

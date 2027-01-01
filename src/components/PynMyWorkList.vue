<script setup lang="ts">
import { computed } from 'vue'
import PynButton from './PynButton.vue'
import PynEmptyState from './PynEmptyState.vue'
import PynIcon from './PynIcon.vue'
import PynIssueRow from './PynIssueRow.vue'
import PynLoading from './PynLoading.vue'
import PynLoadMore from './PynLoadMore.vue'
import PynPullRequestRow from './PynPullRequestRow.vue'
import styles from '../styles/PynMyWorkList.module.scss'
import { useT } from '../state/i18n.state'
import { repoPath, repoSlug } from '../state/repo.state'
import type { MyIssueItem, MyPullItem } from '../types/dashboard.types'
import type { IssueState } from '../types/issue.types'

const props = defineProps<{
  kind: 'issues' | 'pulls'
  /** The loaded rows: `MyIssueItem` for `issues`, `MyPullItem` for `pulls`. */
  items: (MyIssueItem | MyPullItem)[]
  /** Matching rows on the server, across every page. */
  total: number
  /** The server has a further page: Load more emits `more`. */
  hasMore?: boolean
  busy?: boolean
  loading?: boolean
  error?: string
  now?: Date
  /** The state shown; given, there are Open and Closed tabs that emit `update:status`. */
  status?: IssueState
  /** Rows of each state, shown on the tabs. */
  counts?: { open: number; closed: number }
  /** Names the list for assistive technology; the default speaks of your own work. */
  label?: string
  emptyTitle?: string
  emptyDescription?: string
}>()
const emit = defineEmits<{ more: []; retry: []; 'update:status': [status: IssueState] }>()

const { t } = useT()
const repo = (item: MyIssueItem | MyPullItem) => ({
  label: repoSlug(item),
  href: repoPath(item),
})
const words = computed(() =>
  props.kind === 'issues'
    ? {
        count: t('myWorkList.issues.count', props.total),
        label: t('myWorkList.issues.label'),
        title:
          props.status === 'closed'
            ? t('myWorkList.issues.empty.closedTitle')
            : t('myWorkList.issues.empty.title'),
        description: t('myWorkList.issues.empty.description'),
      }
    : {
        count: t('myWorkList.pulls.count', props.total),
        label: t('myWorkList.pulls.label'),
        title:
          props.status === 'closed'
            ? t('myWorkList.pulls.empty.closedTitle')
            : t('myWorkList.pulls.empty.title'),
        description: t('myWorkList.pulls.empty.description'),
      },
)
const text = computed(() => ({
  count: words.value.count,
  label: props.label ?? words.value.label,
  title: props.emptyTitle ?? words.value.title,
  description: props.emptyDescription ?? words.value.description,
}))
</script>

<template>
  <section :class="styles.box" :aria-label="text.label" :aria-busy="loading || undefined">
    <div v-if="status" :class="styles.tabs" role="group" :aria-label="t('myWorkList.status')">
      <button
        v-for="s in ['open', 'closed'] as const"
        :key="s"
        type="button"
        :class="styles.tab"
        :aria-pressed="status === s"
        :data-status-tab="s"
        @click="emit('update:status', s)"
      >
        <PynIcon :name="s === 'closed' ? 'check' : kind === 'pulls' ? 'pull-request' : 'issue'" />{{
          s === 'open' ? t('myWorkList.open') : t('myWorkList.closed')
        }}
        <span v-if="counts" :class="styles.pill">{{ counts[s] }}</span>
      </button>
    </div>
    <div
      v-if="!loading && !error"
      :class="status ? styles.hidden : styles.header"
      aria-live="polite"
      data-count
    >
      {{ text.count }}
    </div>
    <PynLoading v-if="loading" variant="block" />
    <div v-else-if="error" :class="styles.errorBox">
      <p :class="styles.error" role="alert">{{ error }}</p>
      <PynButton :label="t('myWorkList.retry')" variant="secondary" @click="emit('retry')" />
    </div>
    <template v-else-if="items.length">
      <ul :class="styles.rows">
        <template
          v-for="item in items"
          :key="`${repoSlug(item)}${'issue' in item ? `#${item.issue.number}` : `!${item.pull.number}`}`"
        >
          <PynIssueRow
            v-if="'issue' in item"
            :issue="item.issue"
            :repo="repo(item)"
            :filterable="false"
            :now="now"
          />
          <PynPullRequestRow v-else :pull="item.pull" :repo="repo(item)" :now="now" />
        </template>
      </ul>
      <PynLoadMore v-if="hasMore" :busy="busy" @more="emit('more')" />
    </template>
    <PynEmptyState v-else compact :title="text.title" :description="text.description" />
  </section>
</template>

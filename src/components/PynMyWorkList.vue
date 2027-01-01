<script setup lang="ts">
import { computed } from 'vue'
import PynButton from './PynButton.vue'
import PynEmptyState from './PynEmptyState.vue'
import PynIssueRow from './PynIssueRow.vue'
import PynLoading from './PynLoading.vue'
import PynLoadMore from './PynLoadMore.vue'
import PynPullRequestRow from './PynPullRequestRow.vue'
import styles from '../styles/PynMyWorkList.module.scss'
import { useT } from '../state/i18n.state'
import { repoPath, repoSlug } from '../state/repo.state'
import type { MyIssueItem, MyPullItem } from '../types/dashboard.types'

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
}>()
const emit = defineEmits<{ more: []; retry: [] }>()

const { t } = useT()
const repo = (item: MyIssueItem | MyPullItem) => ({
  label: repoSlug(item),
  href: repoPath(item),
})
const text = computed(() =>
  props.kind === 'issues'
    ? {
        count: t('myWorkList.issues.count', props.total),
        label: t('myWorkList.issues.label'),
        title: t('myWorkList.issues.empty.title'),
        description: t('myWorkList.issues.empty.description'),
      }
    : {
        count: t('myWorkList.pulls.count', props.total),
        label: t('myWorkList.pulls.label'),
        title: t('myWorkList.pulls.empty.title'),
        description: t('myWorkList.pulls.empty.description'),
      },
)
</script>

<template>
  <section :class="styles.box" :aria-label="text.label" :aria-busy="loading || undefined">
    <div v-if="!loading && !error" :class="styles.header" aria-live="polite" data-count>
      {{ text.count }}
    </div>
    <PynLoading v-if="loading" variant="block" />
    <div v-else-if="error" :class="styles.errorBox">
      <p :class="styles.error" role="alert">{{ error }}</p>
      <PynButton :label="t('myWorkList.retry')" variant="secondary" @click="emit('retry')" />
    </div>
    <template v-else-if="items.length">
      <ul :class="styles.rows">
        <template v-for="item in items">
          <PynIssueRow
            v-if="'issue' in item"
            :key="`${repoSlug(item)}#${item.issue.number}`"
            :issue="item.issue"
            :repo="repo(item)"
            :filterable="false"
            :now="now"
          />
          <PynPullRequestRow
            v-else
            :key="`${repoSlug(item)}!${item.pull.number}`"
            :pull="item.pull"
            :repo="repo(item)"
            :now="now"
          />
        </template>
      </ul>
      <PynLoadMore v-if="hasMore" :busy="busy" @more="emit('more')" />
    </template>
    <PynEmptyState v-else compact :title="text.title" :description="text.description" />
  </section>
</template>

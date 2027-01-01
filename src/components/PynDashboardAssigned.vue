<script setup lang="ts">
import { computed, useId } from 'vue'
import PynDashboardPanel from './PynDashboardPanel.vue'
import PynIcon from './PynIcon.vue'
import rows from '../styles/PynDashboardRows.module.scss'
import styles from '../styles/PynDashboardAssigned.module.scss'
import { blobPath } from '../state/blob.state'
import { useT } from '../state/i18n.state'
import { repoPath, repoSlug } from '../state/repo.state'
import { byExpiry, formatLease, lockState } from '../utils/lease'
import type { MyIssueItem, MyPullItem } from '../types/dashboard.types'
import type { MyLock } from '../types/lock.types'

type Group = 'issues' | 'pulls' | 'locks'

const props = withDefaults(
  defineProps<{
    issues: MyIssueItem[]
    pulls: MyPullItem[]
    locks: MyLock[]
    /** Totals on the server; each defaults to the rows given. */
    issueTotal?: number
    pullTotal?: number
    lockTotal?: number
    issuesHref?: string
    pullsHref?: string
    locksHref?: string
    /** Rows listed per group. */
    max?: number
    now?: Date
    loading?: boolean
    error?: string
  }>(),
  { issuesHref: '/_/issues', pullsHref: '/_/pulls', locksHref: '/_/locks', max: 5 },
)
const emit = defineEmits<{ retry: []; viewAll: [group: Group, event: MouseEvent] }>()

const { t } = useT()
const id = useId()
const clock = computed(() => props.now ?? new Date())

interface Row {
  key: string
  icon: string
  title: string
  href?: string
  repo: { label: string; href: string }
  detail: string
}
const repo = (r: { owner: string; name: string }) => ({ label: repoSlug(r), href: repoPath(r) })

const groups = computed(() => {
  // An expired lock counts as no lock
  const held = props.locks.filter((l) => lockState(l, undefined, clock.value) !== 'available')
  const expired = props.locks.length - held.length
  const all: {
    id: Group
    heading: string
    href: string
    total: number
    rows: Row[]
    empty?: string
  }[] = [
    {
      id: 'issues',
      heading: t('dashboardAssigned.issues'),
      href: props.issuesHref,
      empty: t('dashboardAssigned.noIssues'),
      total: props.issueTotal ?? props.issues.length,
      rows: props.issues.slice(0, props.max).map((i) => ({
        key: `${repoSlug(i)}#${i.issue.number}`,
        icon: 'issue',
        title: i.issue.title,
        href: i.issue.href,
        repo: repo(i),
        detail: `#${i.issue.number}`,
      })),
    },
    {
      id: 'pulls',
      heading: t('dashboardAssigned.pulls'),
      href: props.pullsHref,
      empty: t('dashboardAssigned.noPulls'),
      total: props.pullTotal ?? props.pulls.length,
      rows: props.pulls.slice(0, props.max).map((p) => ({
        key: `${repoSlug(p)}!${p.pull.number}`,
        icon: 'pull-request',
        title: p.pull.title,
        href: p.pull.href,
        repo: repo(p),
        detail: `!${p.pull.number}`,
      })),
    },
    {
      id: 'locks',
      heading: t('dashboardAssigned.locks'),
      href: props.locksHref,
      total: (props.lockTotal ?? props.locks.length) - expired,
      rows: held
        .sort(byExpiry)
        .slice(0, props.max)
        .map((l) => ({
          key: `${repoSlug(l)}:${l.path}`,
          icon: 'lock',
          title: l.path,
          href: blobPath(l, l.path),
          repo: repo(l),
          detail: t('dashboardAssigned.timeLeft', {
            time: formatLease(l.expires_at, clock.value),
          }),
        })),
    },
  ]
  return all.filter((g) => g.empty || g.rows.length)
})
</script>

<template>
  <PynDashboardPanel
    :heading="t('dashboardAssigned.heading')"
    :loading="loading"
    :error="error"
    retryable
    @retry="emit('retry')"
  >
    <div v-for="g in groups" :key="g.id" :class="styles.group" :data-group="g.id">
      <div :class="styles.head">
        <h3 :id="`${id}-${g.id}`" :class="styles.heading">
          {{ g.heading }} <span :class="styles.count">{{ g.total }}</span>
        </h3>
        <a
          :href="g.href"
          :class="styles.viewAll"
          :aria-label="t('dashboardAssigned.viewAllOf', { group: g.heading })"
          @click="emit('viewAll', g.id, $event)"
          >{{ t('dashboardAssigned.viewAll') }}</a
        >
      </div>
      <ul v-if="g.rows.length" :class="styles.rows" :aria-labelledby="`${id}-${g.id}`">
        <li v-for="r in g.rows" :key="r.key" :class="[rows.row, rows.linked, styles.row]">
          <span :class="rows.icon"><PynIcon :name="r.icon" /></span>
          <span :class="rows.body">
            <a v-if="r.href" :href="r.href" :class="rows.title">{{ r.title }}</a>
            <span v-else :class="rows.title">{{ r.title }}</span>
            <span :class="rows.meta">
              <a :href="r.repo.href" :class="rows.repo">{{ r.repo.label }}</a> · {{ r.detail }}
            </span>
          </span>
        </li>
      </ul>
      <p v-else :class="styles.empty">{{ g.empty }}</p>
    </div>
  </PynDashboardPanel>
</template>

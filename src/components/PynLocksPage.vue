<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { computed, ref } from 'vue'
import PynDataTable from './PynDataTable.vue'
import PynEmptyState from './PynEmptyState.vue'
import PynListSearch from './PynListSearch.vue'
import PynLoadMore from './PynLoadMore.vue'
import PynLoading from './PynLoading.vue'
import PynLockIcon from './PynLockIcon.vue'
import PynPerson from './PynPerson.vue'
import PynReasonForm from './PynReasonForm.vue'
import PynSettingsLayout from './PynSettingsLayout.vue'
import PynTakeOverAction from './PynTakeOverAction.vue'
import styles from '../styles/PynLocksPage.module.scss'
import { filterLockRows, lockRowKey, lockRowState, lockViews } from '../state/locks-page.state'
import { lockUsageText } from '../state/lock-limit.state'
import { blobPath } from '../state/blob.state'
import { takesViewClick } from '../state/tabs.state'
import { formatAgo } from '../utils/ago'
import { formatDateTime } from '../utils/datetime'
import { formatLease, youLabel } from '../utils/lease'
import type { LockListItem, LockView } from '../types/lock.types'
import type { SettingsSection } from '../types/tabs.types'
import type { DataColumn } from '../types/table.types'

const props = withDefaults(
  defineProps<{
    locks: LockListItem[]
    /** The signed-in user: their locks read as "You" and the Mine view appears. */
    me?: string
    /** Link of each view; without one, choosing the view only updates `v-model:view`. */
    hrefs?: Partial<Record<LockView, string>>
    /** Shows Force release on locks held by others. */
    canForce?: boolean
    /** Shows Renew on the viewer's own locks. */
    renewable?: boolean
    /** Locks one person may hold in this repository; with `me`, shows how many the viewer holds. */
    lockLimit?: number
    /** Lock limit of each repository by `owner/name`; with `me`, adds a usage line for each listed repository where the viewer holds locks among the loaded ones. */
    limits?: Record<string, number>
    /** Locks the viewer holds here, for the limit line when only some locks are loaded. */
    heldCount?: number
    /** Shows Take over on locks held by the viewer's own agents. */
    takeable?: boolean
    /** Adds row checkboxes, a select-all header and Release selected / Release all for the viewer's own locks. */
    bulk?: boolean
    loading?: boolean
    error?: string
    now?: Date
    title?: string
    /** Shows Load more under the shown view, which emits `more` with that view. */
    hasMore?: boolean
    /** Disables Load more while the next page loads; also disables the release actions. */
    busy?: boolean
  }>(),
  { title: 'Locks' },
)
const emit = defineEmits<{
  release: [lock: LockListItem]
  renew: [lock: LockListItem]
  takeOver: [lock: LockListItem]
  releaseMany: [locks: LockListItem[]]
  forceRelease: [payload: { lock: LockListItem; reason: string }]
  more: [view: LockView]
}>()
const query = defineModel<string>('query', { default: '' })
const view = defineModel<LockView>('view', { default: 'all' })

const LABELS: Record<LockView, [string, string]> = {
  all: ['All', 'list'],
  mine: ['Mine', 'user'],
  expiring: ['Expiring soon', 'history'],
  stale: ['Stale', 'alert'],
}
const at = computed(() => props.now ?? new Date())
const sections = computed<SettingsSection[]>(() =>
  lockViews(props.me).map((id) => ({
    id,
    label: LABELS[id][0],
    icon: LABELS[id][1],
    href: props.hrefs?.[id] ?? '#',
  })),
)
const rows = computed(() =>
  filterLockRows(props.locks, view.value, query.value, props.me, at.value),
)
const showRepo = computed(() => props.locks.some((l) => l.repo))
const searching = computed(() => query.value.trim() !== '')
const state = (l: LockListItem) => lockRowState(l, props.me, at.value)
const mine = (l: LockListItem) => !!props.me && l.owner === props.me
const columns = computed<DataColumn[]>(() => [
  ...(props.bulk && ownRows.value.length
    ? [{ key: 'select', label: 'Select all', shrink: true, keepHead: true, hideLabel: true }]
    : []),
  { key: 'path', label: showRepo.value ? 'File' : 'Path', primary: true },
  { key: 'holder', label: 'Holder' },
  { key: 'taken', label: 'Taken', shrink: true },
  { key: 'expires', label: 'Expires', shrink: true },
  { key: 'actions', label: 'Actions', hideLabel: true, shrink: true, align: 'end' },
])
const parts = (path: string) => path.split(/(?<=\/)/)
function fileHref(l: LockListItem): string {
  const [owner = '', name = ''] = (l.repo ?? '').split('/')
  return blobPath({ owner, name }, l.path)
}
const held = computed(
  () =>
    props.heldCount ??
    props.locks.filter((l) => mine(l) && lockRowState(l, props.me, at.value) !== 'stale').length,
)
const agentsHold = computed(() =>
  props.locks.some((l) => l.agent && mine(l) && lockRowState(l, props.me, at.value) !== 'stale'),
)
const usage = computed(() =>
  Object.entries(props.limits ?? {})
    .map(([repo, limit]) => ({
      repo,
      limit,
      held: props.locks.filter(
        (l) => l.repo === repo && mine(l) && lockRowState(l, props.me, at.value) !== 'stale',
      ).length,
      agents: props.locks.some(
        (l) =>
          l.repo === repo && l.agent && mine(l) && lockRowState(l, props.me, at.value) !== 'stale',
      ),
    }))
    .filter((u) => u.held > 0),
)
const STATE_LABELS = { mine: 'Yours', locked: 'Locked', expiring: 'Expiring', stale: 'Stale' }
const leaseText = (l: LockListItem) =>
  state(l) === 'stale' ? 'expired' : formatLease(l.expires_at, at.value)

const EMPTY: Record<LockView, [string, string]> = {
  all: ['No locks held', 'Locks appear here while someone has an exclusive file checked out.'],
  mine: ['You hold no locks', 'Check out an exclusive file to lock it.'],
  expiring: ['No locks about to expire', 'Locks with less than 30 minutes left show here.'],
  stale: ['No stale locks', 'Locks whose lease has run out show here.'],
}

const picked = ref<string[]>([])
const ownRows = computed(() => rows.value.filter(mine))
const chosen = computed(() => ownRows.value.filter((l) => picked.value.includes(lockRowKey(l))))
const allChosen = computed(
  () => !!ownRows.value.length && chosen.value.length === ownRows.value.length,
)

function toggle(l: LockListItem, on: boolean) {
  const key = lockRowKey(l)
  picked.value = on ? [...picked.value, key] : picked.value.filter((k) => k !== key)
}

function toggleAll(on: boolean) {
  picked.value = on ? ownRows.value.map(lockRowKey) : []
}

function releaseMany(locks: LockListItem[]) {
  emit('releaseMany', locks)
  picked.value = []
}

function select(id: string, e: MouseEvent) {
  if (takesViewClick(e, !!props.hrefs?.[id as LockView])) view.value = id as LockView
}

const forcing = ref('')
function confirm(lock: LockListItem, reason: string) {
  emit('forceRelease', { lock, reason })
  forcing.value = ''
}
</script>

<template>
  <PynSettingsLayout
    :sections="sections"
    :current="view"
    label="Lock views"
    :title="title"
    :class="styles.page"
    @select="select"
  >
    <p v-if="me && lockLimit !== undefined" :class="styles.usage" data-lock-usage>
      {{ lockUsageText(held, lockLimit, undefined, agentsHold)
      }}<template v-if="held >= lockLimit">. Release one to lock another file.</template>
    </p>
    <ul v-if="me && usage.length" :class="styles.limits" aria-label="Lock limits" data-lock-limits>
      <li v-for="u in usage" :key="u.repo" data-limit-repo>
        {{ lockUsageText(u.held, u.limit, `in ${u.repo}`, u.agents)
        }}<template v-if="u.held >= u.limit">. Release one to lock another file.</template>
      </li>
    </ul>
    <PynListSearch v-model="query" label="Search locks" placeholder="Search locks…" />
    <PynLoading v-if="loading" label="Loading locks" variant="block" />
    <p v-else-if="error" :class="styles.error" role="alert">{{ error }}</p>
    <PynEmptyState
      v-else-if="!rows.length"
      :title="searching ? 'No matching locks' : EMPTY[view][0]"
      :description="searching ? 'No lock matches the search text.' : EMPTY[view][1]"
      icon="lock"
      :heading-level="3"
      compact
      :class="styles.empty"
    />
    <template v-else>
      <div
        v-if="bulk && ownRows.length"
        :class="styles.bulk"
        role="toolbar"
        aria-label="Bulk release"
      >
        <span :class="styles.count" aria-live="polite">{{ chosen.length }} selected</span>
        <button
          type="button"
          :class="styles.quiet"
          :disabled="busy || !chosen.length"
          @click="releaseMany(chosen)"
        >
          Release selected
        </button>
        <button type="button" :class="styles.danger" :disabled="busy" @click="releaseMany(ownRows)">
          Release all
        </button>
      </div>
      <PynDataTable
        :class="styles.list"
        :columns="columns"
        :rows="rows"
        :row-key="lockRowKey"
        :label="title"
        :row-class="styles.row"
        :row-attrs="(l) => ({ 'data-state': state(l) })"
        :has-detail="(l) => forcing === lockRowKey(l)"
      >
        <template #head-select>
          <input
            type="checkbox"
            :class="styles.check"
            aria-label="Select all of your locks"
            :checked="allChosen"
            :indeterminate="!!chosen.length && !allChosen"
            :disabled="!ownRows.length || busy"
            @change="toggleAll(($event.target as HTMLInputElement).checked)"
          />
        </template>
        <template #cell-select="{ row: l }">
          <input
            v-if="mine(l)"
            type="checkbox"
            :class="styles.check"
            :aria-label="`Select ${l.path}`"
            :checked="picked.includes(lockRowKey(l))"
            :disabled="busy"
            @change="toggle(l, ($event.target as HTMLInputElement).checked)"
          />
        </template>
        <template #cell-path="{ row: l }">
          <span :class="styles.path"
            ><PynLockIcon :class="styles.lockIcon" /><a
              v-if="l.repo"
              :href="fileHref(l)"
              :class="styles.file"
              ><span :class="styles.repo">{{ l.repo }}</span
              >{{ ' ' }}<span :class="styles.separator" aria-hidden="true">›</span>{{ ' '
              }}<span
                ><template v-for="(part, i) in parts(l.path)" :key="i"
                  >{{ part }}<wbr /></template></span></a
            ><span v-else
              ><template v-for="(part, i) in parts(l.path)" :key="i">{{ part }}<wbr /></template
            ></span>
          </span>
          <span v-if="l.error" :class="styles.failure" role="alert">{{ l.error }}</span>
        </template>
        <template #cell-holder="{ row: l }">
          <span v-if="mine(l)" :class="styles.you">{{ youLabel(l.agent, 'You') }}</span>
          <PynPerson v-else-if="l.owner" :name="l.owner" :identity="l.identity" account />
          <span v-else :class="styles.nameless">Locked</span>
        </template>
        <template #cell-taken="{ row: l }">
          <span v-if="l.acquired_at" :class="styles.taken" :title="formatDateTime(l.acquired_at)">{{
            formatAgo(l.acquired_at, at)
          }}</span>
        </template>
        <template #cell-expires="{ row: l }">
          <span
            :class="[styles.state, styles[state(l)]]"
            :title="l.expires_at ? formatDateTime(l.expires_at) : undefined"
            data-lease
            >{{ STATE_LABELS[state(l)] }}
            <span v-if="l.expires_at" :class="styles.lease">{{ leaseText(l) }}</span></span
          >
        </template>
        <template #cell-actions="{ row: l }">
          <button
            v-if="mine(l) && renewable && state(l) !== 'stale'"
            type="button"
            :class="styles.quiet"
            :disabled="busy"
            :aria-label="`Renew ${l.path}`"
            @click="emit('renew', l)"
          >
            Renew
          </button>
          <PynTakeOverAction
            v-if="mine(l) && takeable && l.agent"
            :class="styles.quiet"
            :path="l.path"
            :agent="l.agent"
            :disabled="busy"
            @take-over="emit('takeOver', l)"
          />
          <button
            v-if="mine(l)"
            type="button"
            :class="styles.quiet"
            :disabled="busy"
            :aria-label="`Release ${l.path}`"
            @click="emit('release', l)"
          >
            Release
          </button>
          <button
            v-else-if="canForce && forcing !== lockRowKey(l)"
            type="button"
            :class="styles.danger"
            :disabled="busy"
            :aria-label="`Force release ${l.path}`"
            @click="forcing = lockRowKey(l)"
          >
            Force release
          </button>
        </template>
        <template #detail="{ row: l }">
          <PynReasonForm
            :label="`Reason for releasing ${l.path}`"
            confirm-label="Force release"
            :busy="busy"
            @confirm="confirm(l, $event)"
            @cancel="forcing = ''"
          />
        </template>
      </PynDataTable>
    </template>
    <PynLoadMore v-if="hasMore && !loading && !error" :busy="busy" @more="emit('more', view)" />
  </PynSettingsLayout>
</template>

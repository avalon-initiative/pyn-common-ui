<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { computed, ref } from 'vue'
import PynBranchPull from './PynBranchPull.vue'
import PynAvatar from './PynAvatar.vue'
import PynBranchDialog from './PynBranchDialog.vue'
import PynEmptyState from './PynEmptyState.vue'
import PynIcon from './PynIcon.vue'
import PynListSearch from './PynListSearch.vue'
import PynLoadMore from './PynLoadMore.vue'
import PynLoading from './PynLoading.vue'
import PynMenu from './PynMenu.vue'
import PynSettingsLayout from './PynSettingsLayout.vue'
import PynPerson from './PynPerson.vue'
import styles from '../styles/PynBranchesPage.module.scss'
import { availableViews, branchGroups } from '../state/branches-page.state'
import { branchCount } from '../state/branch-list.state'
import { takesViewClick } from '../state/tabs.state'
import { copyText } from '../utils/copy'
import { formatAgo } from '../utils/ago'
import type { BranchListItem, BranchView } from '../types/branch.types'
import type { SettingsSection } from '../types/tabs.types'

const props = withDefaults(
  defineProps<{
    branches: BranchListItem[]
    defaultBranch?: string
    /** Link of each view; without one, choosing the view only updates `v-model:view`. */
    hrefs?: Partial<Record<BranchView, string>>
    /** Names for the Yours, Active and Stale views; a view shows only when its list is given. */
    yours?: string[]
    active?: string[]
    stale?: string[]
    canCreate?: boolean
    canDelete?: boolean
    /** Adds a Rename action to each branch row; the dialog and `rename` event are built in. */
    canRename?: boolean
    loading?: boolean
    error?: string
    now?: Date
    /** Shows Load more under the shown view, which emits `more` with that view. */
    hasMore?: boolean
    /** Disables Load more while the next page loads. */
    busy?: boolean
  }>(),
  { canCreate: true },
)
const emit = defineEmits<{
  newBranch: []
  delete: [name: string]
  rename: [name: string, newName: string]
  copy: [name: string]
  more: [view: BranchView]
}>()
const query = defineModel<string>('query', { default: '' })
const view = defineModel<BranchView>('view', { default: 'branches' })

const LABELS: Record<BranchView, [string, string]> = {
  branches: ['Branches', 'branch'],
  yours: ['Yours', 'user'],
  active: ['Active', 'history'],
  stale: ['Stale', 'history'],
  all: ['All', 'list'],
}
const filters = computed(() => ({ yours: props.yours, active: props.active, stale: props.stale }))
const sections = computed<SettingsSection[]>(() =>
  availableViews(filters.value).map((id) => ({
    id,
    label: LABELS[id][0],
    icon: LABELS[id][1],
    href: props.hrefs?.[id] ?? '#',
  })),
)
const groups = computed(() =>
  branchGroups(props.branches, view.value, query.value, filters.value, props.defaultBranch),
)
const showPull = computed(() => props.branches.some((b) => b.pull))
const searching = computed(() => query.value.trim() !== '')
const copied = ref('')
const renaming = ref('')

async function copy(name: string) {
  if (await copyText(name)) {
    copied.value = name
    emit('copy', name)
  }
}
const ago = (iso: string) => formatAgo(iso, props.now ?? new Date())
const menuItems = (b: BranchListItem) => [
  ...(b.compareHref ? [{ id: 'compare', label: 'Compare', href: b.compareHref }] : []),
  ...(props.canRename ? [{ id: 'rename', label: 'Rename' }] : []),
  { id: 'copy', label: 'Copy name' },
]

function select(id: string, e: MouseEvent) {
  if (takesViewClick(e, !!props.hrefs?.[id as BranchView])) view.value = id as BranchView
}

function pick(id: string, name: string) {
  if (id === 'copy') void copy(name)
  else if (id === 'rename') renaming.value = name
}

function rename(name: string, newName: string) {
  renaming.value = ''
  emit('rename', name, newName)
}
</script>

<template>
  <PynSettingsLayout
    :sections="sections"
    :current="view"
    label="Branch views"
    title="Branches"
    :class="styles.page"
    @select="select"
  >
    <template v-if="canCreate" #actions>
      <button type="button" :class="styles.create" @click="emit('newBranch')">New branch</button>
    </template>
    <PynListSearch v-model="query" label="Search branches" placeholder="Search branches…" />
    <PynLoading v-if="loading" label="Loading branches" variant="block" />
    <p v-else-if="error" :class="styles.error" role="alert">{{ error }}</p>
    <PynEmptyState
      v-else-if="!groups.length"
      :title="searching ? 'No matching branches' : 'No branches'"
      :description="
        searching ? 'No branch name contains the search text.' : 'Nothing to show in this view yet.'
      "
      :heading-level="3"
      compact
    />
    <section
      v-for="g in groups"
      v-else
      :key="g.id"
      :class="styles.group"
      :aria-labelledby="`branches-${g.id}`"
    >
      <component
        :is="g.collapsed ? 'details' : 'div'"
        :open="g.collapsed ? searching || undefined : undefined"
        :data-collapsed="g.collapsed || undefined"
      >
        <component :is="g.collapsed ? 'summary' : 'div'" :class="g.collapsed && styles.summary">
          <h3 :id="`branches-${g.id}`" :class="styles.heading">
            {{ g.title }}
            <span v-if="g.collapsed" :class="styles.groupCount">{{ g.rows.length }}</span>
          </h3>
        </component>
        <div :class="styles.box">
          <table :class="[styles.table, showPull && styles.withPull]">
            <thead>
              <tr>
                <th scope="col">Branch</th>
                <th scope="col" :class="styles.updated">Updated</th>
                <th v-if="showPull" scope="col" :class="styles.pullCol">Pull request</th>
                <th scope="col" :class="styles.num">Behind</th>
                <th scope="col" :class="styles.num">Ahead</th>
                <th scope="col" :class="styles.actions">
                  <span :class="styles.hidden">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="b in g.rows"
                :key="b.name"
                :data-default="b.isDefault || undefined"
                :data-merged="b.pull?.state === 'merged' || undefined"
              >
                <td :class="styles.branch">
                  <span :class="styles.chipRow">
                    <a v-if="b.href" :href="b.href" :class="styles.chip" :title="b.name">{{
                      b.name
                    }}</a>
                    <span v-else :class="styles.chip" :title="b.name">{{ b.name }}</span>
                    <button
                      type="button"
                      :class="styles.icon"
                      :aria-label="`Copy branch name ${b.name}`"
                      :title="copied === b.name ? 'Copied' : 'Copy branch name'"
                      @click="copy(b.name)"
                    >
                      <PynIcon :name="copied === b.name ? 'check' : 'copy'" />
                    </button>
                  </span>
                  <PynBranchPull
                    v-if="b.pull"
                    :pull="b.pull"
                    :class="styles.pullUnder"
                    data-pull-inline
                  />
                </td>
                <td :class="styles.updated">
                  <span v-if="b.updatedAt" :class="styles.who">
                    <PynAvatar
                      v-if="b.updatedBy"
                      :username="b.updatedBy.username"
                      :name="b.updatedBy.name"
                      :src="b.updatedBy.avatarUrl"
                      size="sm"
                    /><span
                      v-if="b.updatedBy"
                      :class="styles.author"
                      :title="b.updatedBy.name || b.updatedBy.username"
                      data-author
                    >
                      <PynPerson :name="b.updatedBy.username" /></span
                    >{{ ago(b.updatedAt) }}
                  </span>
                  <span v-else :class="styles.none">-</span>
                </td>
                <td v-if="showPull" :class="styles.pullCol">
                  <PynBranchPull v-if="b.pull" :pull="b.pull" data-pull />
                </td>
                <template v-if="b.isDefault">
                  <td colspan="2" :class="styles.num">
                    <span :class="styles.badge">Default</span>
                  </td>
                </template>
                <template v-else>
                  <td :class="styles.num" data-behind>
                    {{ b.behind === undefined ? '-' : branchCount(b.behind, b.countsCapped) }}
                  </td>
                  <td :class="styles.num" data-ahead>
                    {{ b.ahead === undefined ? '-' : branchCount(b.ahead, b.countsCapped) }}
                  </td>
                </template>
                <td :class="styles.actions">
                  <span :class="styles.tools">
                    <button
                      v-if="canDelete && !b.isDefault && b.pull?.state === 'merged'"
                      type="button"
                      :class="styles.deleteMain"
                      :aria-label="`Delete branch ${b.name}`"
                      data-delete-main
                      @click="emit('delete', b.name)"
                    >
                      Delete
                    </button>
                    <button
                      v-else-if="canDelete && !b.isDefault"
                      type="button"
                      :class="styles.icon"
                      :aria-label="`Delete branch ${b.name}`"
                      title="Delete branch"
                      @click="emit('delete', b.name)"
                    >
                      <PynIcon name="trash" />
                    </button>
                    <PynMenu
                      :label="`More actions for ${b.name}`"
                      :items="menuItems(b)"
                      fixed
                      @select="(id) => pick(id, b.name)"
                      ><PynIcon name="more" /></PynMenu
                  ></span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </component>
    </section>
    <PynLoadMore v-if="hasMore && !loading && !error" :busy="busy" @more="emit('more', view)" />
    <PynBranchDialog
      v-if="canRename"
      :open="!!renaming"
      mode="rename"
      :name="renaming"
      :branches="branches"
      @close="renaming = ''"
      @rename="rename"
    />
  </PynSettingsLayout>
</template>

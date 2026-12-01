<script setup lang="ts">
import { computed } from 'vue'
import styles from '../styles/PynProfileLayout.module.scss'
import PynRepoList from './PynRepoList.vue'
import PynActivity from './PynActivity.vue'
import PynPageColumns from './PynPageColumns.vue'
import PynPinned from './PynPinned.vue'
import PynTabs from './PynTabs.vue'
import { orgPath } from '../state/org.state'
import { profileTabs } from '../state/profile.state'
import type { ProfileList, ProfileView } from '../state/profile.state'
import type { OrgInfo } from '../types/org.types'
import type { RepoListItem } from '../types/repo.types'
import type { ActivityEntry } from '../types/tree.types'

const props = defineProps<{
  /** Shows the tab bar (Overview, Repositories, Stars, Usage) for this account. */
  username?: string
  /** The open tab; empty is Overview. */
  current?: ProfileView
  /** Adds the Usage tab, for the viewer's own profile. */
  self?: boolean
  /** Adds the Stars tab with this count, or without a count when null; the tab is hidden when omitted. */
  stars?: number | null
  /** Rows of the Stars tab; the `starred` slot replaces them. */
  starredRepos?: RepoListItem[]
  /** Stars tab count, winning over `stars`; also shows the tab. */
  starCount?: number
  /** Shown in the repositories lists; the `repositories` slot replaces them. */
  repos?: RepoListItem[]
  /** Repositories tab and list count; defaults to the loaded `repos`. */
  repositoryCount?: number
  /** Organizations shared with the viewer; the section is hidden when empty. */
  orgs?: OrgInfo[]
  /** Recent activity; the section is hidden when omitted. */
  activityEntries?: ActivityEntry[]
  now?: Date
  /** Shows Load more under the shown list (Stars or repositories); `more` names that list. */
  hasMore?: boolean
  /** Disables Load more while the next page loads. */
  busy?: boolean
}>()
const emit = defineEmits<{ more: [list: ProfileList] }>()

const starTotal = computed(() => props.starCount ?? props.stars)
const tabs = computed(() =>
  props.username
    ? profileTabs(props.username, {
        current: props.current,
        repos: props.repositoryCount ?? props.repos?.length,
        stars: starTotal.value,
        self: props.self,
      })
    : [],
)
const overview = computed(() => !props.current)
</script>

<template>
  <div :class="styles.layout">
    <PynTabs v-if="tabs.length" :items="tabs" label="Profile" />
    <PynPageColumns start :sticky="false" side-label="Profile">
      <slot>
        <div :class="styles.main">
          <slot v-if="current === 'stars'" name="starred">
            <PynRepoList
              boxed
              :repos="starredRepos ?? []"
              :total="starTotal ?? undefined"
              :now="now"
              :has-more="hasMore"
              :busy="busy"
              empty="No starred repositories."
              @more="emit('more', 'starred')"
            />
          </slot>
          <template v-else>
            <template v-if="overview">
              <slot name="readme" />
              <PynPinned><slot name="pinned" /></PynPinned>
            </template>
            <section :class="styles.section" aria-labelledby="profile-repos-title">
              <h2 id="profile-repos-title" :class="overview ? styles.title : styles.hidden">
                Repositories
              </h2>
              <slot name="repositories">
                <PynRepoList
                  boxed
                  :repos="repos ?? []"
                  :total="repositoryCount"
                  :now="now"
                  :has-more="hasMore"
                  :busy="busy"
                  empty="No repositories to show."
                  @more="emit('more', 'repos')"
                >
                  <template v-if="$slots.repositoryActions" #actions>
                    <slot name="repositoryActions" />
                  </template>
                </PynRepoList>
              </slot>
            </section>
          </template>
        </div>
      </slot>
      <template #side>
        <slot name="profile" />
        <section v-if="$slots.organizations || orgs?.length" aria-labelledby="profile-orgs-title">
          <h2 id="profile-orgs-title" :class="styles.sideTitle">Organizations</h2>
          <slot name="organizations">
            <ul :class="styles.orgs">
              <li v-for="org in orgs" :key="org.id">
                <a :href="orgPath(org.name)" :class="styles.org">{{ org.name }}</a>
                <span v-if="org.role" :class="styles.pill" data-role>{{ org.role }}</span>
              </li>
            </ul>
          </slot>
        </section>
        <div v-if="$slots.activity || activityEntries" :class="styles.panel">
          <slot name="activity">
            <PynActivity v-if="activityEntries" :entries="activityEntries" :now="now" />
          </slot>
        </div>
      </template>
    </PynPageColumns>
  </div>
</template>

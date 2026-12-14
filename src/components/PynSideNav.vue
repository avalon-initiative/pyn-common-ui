<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { computed } from 'vue'
import PynAvatar from './PynAvatar.vue'
import PynIcon from './PynIcon.vue'
import styles from '../styles/PynSideNav.module.scss'
import { orgPath } from '../state/org.state'
import { initials } from '../state/profile.state'
import { repoPath, repoSlug } from '../state/repo.state'
import type { NavItem } from '../state/shell.state'
import type { OrgRef } from '../types/org.types'
import type { RepoRef } from '../types/repo.types'

const props = defineProps<{
  account: string
  /** Shown beside the account name and used for the avatar initials. */
  displayName?: string | null
  avatarUrl?: string | null
  items: NavItem[]
  extraNav?: NavItem[]
  current: string
  repos: RepoRef[]
  currentRepo?: string
  orgs?: OrgRef[]
  currentOrg?: string
}>()
const allItems = computed(() => [...props.items, ...(props.extraNav ?? [])])

const hasBadge = (item: NavItem) =>
  item.badge !== undefined && item.badge !== '' && item.badge !== 0
</script>

<template>
  <nav :class="styles.side" aria-label="Main">
    <p :class="styles.switcher">
      <PynAvatar
        v-if="displayName || avatarUrl"
        :username="account"
        :name="displayName"
        :src="avatarUrl"
        size="sm"
      />
      <span v-else :class="styles.avatar" data-initials>{{ initials(account) }}</span>
      <span :class="styles.account" :title="displayName || account">{{
        displayName || account
      }}</span>
    </p>
    <ul :class="styles.list">
      <li v-for="item in allItems" :key="item.id">
        <a
          :href="item.href"
          :class="styles.link"
          :aria-current="item.id === current ? 'page' : undefined"
        >
          <PynIcon v-if="item.icon" :name="item.icon" />{{ item.label
          }}<template v-if="hasBadge(item)">
            <span :class="styles.badge" aria-hidden="true">{{ item.badge }}</span>
            <span :class="styles.hidden">{{ item.badge }} pending</span>
          </template>
        </a>
      </li>
    </ul>
    <template v-if="orgs?.length">
      <h2 :class="styles.heading">Your organizations</h2>
      <ul :class="styles.list">
        <li v-for="org in orgs" :key="org.name">
          <a
            :href="orgPath(org.name)"
            :class="styles.link"
            :aria-current="org.name === currentOrg ? 'true' : undefined"
          >
            <PynIcon name="user" /><span :class="styles.repo" :title="org.name">{{
              org.name
            }}</span>
          </a>
        </li>
      </ul>
    </template>
    <h2 :class="styles.heading">Your repositories</h2>
    <ul v-if="repos.length" :class="styles.list">
      <li v-for="repo in repos" :key="repoSlug(repo)">
        <a
          :href="repoPath(repo)"
          :class="styles.link"
          :aria-current="repoSlug(repo) === currentRepo ? 'true' : undefined"
        >
          <PynIcon name="repo" /><span :class="styles.repo" :title="repoSlug(repo)">{{
            repoSlug(repo)
          }}</span>
        </a>
      </li>
    </ul>
    <p v-else :class="styles.empty">None yet.</p>
  </nav>
</template>

<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { computed } from 'vue'
import PynLockBadge from './PynLockBadge.vue'
import PynIcon from './PynIcon.vue'
import styles from '../styles/PynLockedFiles.module.scss'
import { repoPath } from '../state/repo.state'
import { byAcquired, byExpiry } from '../utils/lease'
import type { LockInfo } from '../types/lock.types'

const props = withDefaults(
  defineProps<{
    locks: LockInfo[]
    owner: string
    name: string
    me?: string
    now?: Date
    /** Locks listed; the rest are behind View all. */
    max?: number
    /** `expiry` lists the soonest to expire first, `recent` the newest; untimed locks go last. */
    order?: 'expiry' | 'recent'
  }>(),
  { max: 5, order: 'expiry' },
)
const shown = computed(() =>
  [...props.locks].sort(props.order === 'recent' ? byAcquired : byExpiry).slice(0, props.max),
)
</script>

<template>
  <section :class="styles.card" aria-labelledby="locked-title">
    <div :class="styles.head">
      <h2 id="locked-title" :class="styles.title">Locked files</h2>
      <a :href="repoPath({ owner, name }, 'locks')" :class="styles.more"
        >View all<template v-if="locks.length > shown.length"> ({{ locks.length }})</template></a
      >
    </div>
    <ul
      v-if="shown.length"
      :class="styles.list"
      :aria-label="order === 'recent' ? 'Most recent locks' : 'Next locks to expire'"
    >
      <li v-for="lock in shown" :key="lock.path" :class="styles.item">
        <PynIcon name="file" :class="styles.icon" />
        <span :class="styles.path">{{ lock.path }}</span>
        <PynLockBadge :lock="lock" :me="me" :now="now" />
      </li>
    </ul>
    <p v-else :class="styles.empty">No files are locked.</p>
  </section>
</template>

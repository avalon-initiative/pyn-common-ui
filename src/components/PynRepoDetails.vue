<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import PynIcon from './PynIcon.vue'
import styles from '../styles/PynRepoDetails.module.scss'
import { formatDate, formatDateTime } from '../utils/datetime'
import { formatAgo } from '../utils/ago'
import { pluralize, pluralWord } from '../utils/plural'
import { LOCK_LIMIT_SOURCES } from '../state/lock-limit.state'
import type { LockLimitSource } from '../types/lock.types'
import type { Visibility } from '../types/repo.types'

defineProps<{
  owner: string
  visibility: Visibility
  leaseHours: number
  createdAt: string
  updatedAt?: string | null
  files: number
  exclusiveFiles: number
  sharedFiles: number
  now?: Date
  /** Locks one person may hold at once; omitted hides the row. */
  maxLocks?: number
  maxLocksSource?: LockLimitSource
  /** The longest one lock may be held, renewals included; omitted or null hides the row. */
  maxLeaseHours?: number | null
  /** Shows the heading, which is otherwise only read to assistive technology. */
  heading?: boolean
}>()
</script>

<template>
  <section :class="styles.card" aria-labelledby="details-title">
    <h2 id="details-title" :class="heading ? styles.title : styles.hidden">Repository Details</h2>
    <ul :class="styles.list">
      <li><PynIcon name="user" /><strong>Owner</strong> {{ owner }}</li>
      <li :class="styles.cap">
        <PynIcon name="eye" /><strong>{{ visibility }}</strong>
      </li>
      <li>
        <PynIcon name="file" /><strong>{{ files }}</strong> {{ pluralWord(files, 'file') }}
      </li>
      <li>
        <PynIcon name="lock" /><strong>{{ exclusiveFiles }}</strong> exclusive
      </li>
      <li>
        <PynIcon name="repo" /><strong>{{ sharedFiles }}</strong> shared
      </li>
      <li>
        <PynIcon name="key" /><strong>{{ pluralize(leaseHours, 'hour') }}</strong> lease
      </li>
      <li v-if="maxLeaseHours">
        <PynIcon name="history" /><strong>{{ pluralize(maxLeaseHours, 'hour') }}</strong> longest
        hold
      </li>
      <li v-if="maxLocks !== undefined" data-lock-limit>
        <PynIcon name="shield" />Lock limit <strong>{{ maxLocks }}</strong> per person<span
          v-if="maxLocksSource"
          :class="styles.source"
        >
          · {{ LOCK_LIMIT_SOURCES[maxLocksSource] }}</span
        >
      </li>
      <li :title="updatedAt ? formatDateTime(updatedAt) : undefined">
        <PynIcon name="history" />Last revision
        <strong>{{ updatedAt ? formatAgo(updatedAt, now ?? new Date()) : 'none yet' }}</strong>
      </li>
      <li>
        <PynIcon name="list" />Created <strong>{{ formatDate(createdAt) }}</strong>
      </li>
    </ul>
  </section>
</template>

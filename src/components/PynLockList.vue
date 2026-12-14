<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import PynAvatar from './PynAvatar.vue'
import PynLockBadge from './PynLockBadge.vue'
import PynLockIcon from './PynLockIcon.vue'
import styles from '../styles/PynLockList.module.scss'
import type { LockInfo } from '../types/lock.types'

withDefaults(
  defineProps<{
    locks: LockInfo[]
    /** Accessible name of the list. */
    label?: string
    me?: string
    now?: Date
    /** Shown in place of an empty list. */
    emptyText?: string
  }>(),
  { label: 'Locked files', emptyText: 'No files are locked.' },
)
</script>

<template>
  <ul v-if="locks.length" :class="styles.list" :aria-label="label">
    <li v-for="lock in locks" :key="lock.path" :class="styles.row">
      <!-- The badge names the holder, so the avatar stays decorative. -->
      <span :class="styles.holder" aria-hidden="true">
        <PynAvatar
          v-if="lock.owner"
          :username="lock.identity?.user ?? lock.owner"
          :name="lock.identity?.display_name"
          :src="lock.identity?.avatar_url"
          size="sm"
        />
        <PynLockIcon v-else :class="styles.icon" />
      </span>
      <span :class="styles.path">{{ lock.path }}</span>
      <!-- Identity dropped so the badge shows no second avatar. -->
      <PynLockBadge :lock="{ ...lock, identity: null }" :me="me" :now="now" />
    </li>
  </ul>
  <p v-else :class="styles.empty">{{ emptyText }}</p>
</template>

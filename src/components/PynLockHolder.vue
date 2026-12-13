<script setup lang="ts">
import { computed } from 'vue'
import PynLockIcon from './PynLockIcon.vue'
import PynTooltip from './PynTooltip.vue'
import styles from '../styles/PynLockHolder.module.scss'
import { formatLease, lockState, youLabel } from '../utils/lease'
import type { LockInfo } from '../types/lock.types'

const props = defineProps<{
  lock?: LockInfo | null
  /** The signed-in user, so their own locks read as "you". */
  me?: string
  /** Locked files inside a folder; shown when there is no lock on the row itself. */
  count?: number | null
  now?: Date
}>()

const at = computed(() => props.now ?? new Date())
const state = computed(() => lockState(props.lock, props.me, at.value))
const badge = computed(() => {
  const lock = props.lock
  if (lock && state.value !== 'available') {
    const mine = state.value === 'mine'
    const who = mine ? youLabel(lock.agent, 'you') : lock.owner
    const left = formatLease(lock.expires_at, at.value)
    const hint = (who ? `Locked by ${who}` : 'Locked') + (left ? `, ${left} left` : '')
    return { kind: mine ? 'mine' : 'locked', text: who || 'Locked', hint }
  }
  const n = props.count ?? 0
  if (n <= 0) return null
  return {
    kind: 'locked',
    text: String(n),
    hint: `${n} ${n === 1 ? 'file' : 'files'} locked inside`,
  }
})
</script>

<template>
  <PynTooltip v-if="badge" :text="badge.hint">
    <span
      :class="[styles.badge, styles[badge.kind]]"
      :data-holder="badge.kind"
      role="img"
      :aria-label="badge.hint"
      tabindex="0"
    >
      <PynLockIcon :class="styles.icon" />
      <span :class="styles.text">{{ badge.text }}</span>
    </span>
  </PynTooltip>
</template>

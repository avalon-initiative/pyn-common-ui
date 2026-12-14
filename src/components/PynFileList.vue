<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { computed } from 'vue'
import PynIcon from './PynIcon.vue'
import PynLockHolder from './PynLockHolder.vue'
import PynModeBadge from './PynModeBadge.vue'
import PynRowTime from './PynRowTime.vue'
import styles from '../styles/PynFileList.module.scss'
import { rowTime, splitPath } from '../state/files.state'
import type { FileRow } from '../types/lock.types'

const props = defineProps<{
  rows: FileRow[]
  me?: string
  now?: Date
}>()

const times = computed(() => {
  const at = props.now ?? new Date()
  return new Map(props.rows.map((r) => [r.path, rowTime(r.lock, r.last_change_at, at)]))
})
</script>

<template>
  <ul v-if="rows.length" :class="styles.list">
    <li v-for="row in rows" :key="row.path" :class="styles.row">
      <span :class="styles.mode"><PynModeBadge :mode="row.mode" /></span>
      <span :class="styles.path"
        ><PynIcon name="file" :class="styles.icon" /><span :class="styles.dir">{{
          splitPath(row.path).dir
        }}</span
        ><wbr /><span :class="styles.name">{{ splitPath(row.path).name }}</span></span
      >
      <span :class="styles.time"
        ><PynRowTime v-if="times.get(row.path)" :time="times.get(row.path)" /><template
          v-else-if="row.revision != null"
          >r{{ row.revision }}</template
        ></span
      >
      <span :class="styles.lock"><PynLockHolder :lock="row.lock" :me="me" :now="now" /></span>
    </li>
  </ul>
  <p v-else :class="styles.empty">No files.</p>
</template>

<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { computed } from 'vue'
import PynIcon from './PynIcon.vue'
import PynLatestChange from './PynLatestChange.vue'
import PynLockHolder from './PynLockHolder.vue'
import PynModeBadge from './PynModeBadge.vue'
import PynRowTime from './PynRowTime.vue'
import PynSignatureBadge from './PynSignatureBadge.vue'
import styles from '../styles/PynTree.module.scss'
import { blobPath } from '../state/blob.state'
import { rowTime } from '../state/files.state'
import { folderFilter, revisionLabel } from '../state/history.state'
import { foldersFirst, latestChange, treePath } from '../state/tree.state'
import { repoPath } from '../state/repo.state'
import type { Revision } from '../types/repo.types'
import type { TreeEntry } from '../types/tree.types'

const props = defineProps<{
  entries: TreeEntry[]
  owner: string
  name: string
  me?: string
  now?: Date
  /** Branch the row links keep; omitted is the default branch. */
  branch?: string
  /** The listed folder, for the History link; empty is the root. */
  path?: string
  /** The header's latest change; omitted uses the newest among the entries. */
  latest?: Revision | null
}>()

const rows = computed(() => foldersFirst(props.entries))
const times = computed(() => {
  const at = props.now ?? new Date()
  return new Map(props.entries.map((e) => [e.path, rowTime(e.lock, e.last_change?.created_at, at)]))
})
const header = computed(() => props.latest ?? latestChange(props.entries))
const historyHref = computed(() => {
  const r = { owner: props.owner, name: props.name }
  const base = repoPath(r, 'history', props.branch)
  if (!props.path) return base
  return `${base}${base.includes('?') ? '&' : '?'}filter=${encodeURIComponent(folderFilter(props.path))}`
})
</script>

<template>
  <div v-if="entries.length" :class="styles.box">
    <PynLatestChange v-if="header" :change="header" :now="now" :history-href="historyHref" />
    <table :class="styles.table">
      <caption :class="styles.caption">
        Files
      </caption>
      <colgroup>
        <col :class="styles.colMode" />
        <col :class="styles.colName" />
        <col />
        <col :class="styles.colTime" />
        <col :class="styles.colLock" />
      </colgroup>
      <tbody>
        <tr v-for="e in rows" :key="e.path" :class="styles.row" :data-kind="e.kind">
          <td :class="styles.mode"><PynModeBadge v-if="e.kind !== 'folder'" :mode="e.mode" /></td>
          <td :class="styles.name">
            <PynIcon :name="e.kind" :class="styles.icon" />
            <a
              :href="(e.kind === 'folder' ? treePath : blobPath)({ owner, name }, e.path, branch)"
              >{{ e.name }}</a
            >
          </td>
          <td :class="styles.message">
            <span
              v-if="e.last_change"
              :title="`${revisionLabel(e.last_change)} by ${e.last_change.author}`"
              >{{ e.last_change.message || '(no message)' }}</span
            >
            <span v-else>No revision yet</span>
            <PynSignatureBadge
              v-if="e.last_change"
              :verification="e.last_change.verification"
              :class="styles.signature"
            />
          </td>
          <td :class="styles.time">
            <PynRowTime :time="times.get(e.path)" />
          </td>
          <td :class="styles.lock">
            <PynLockHolder
              v-if="e.kind !== 'folder'"
              :lock="e.lock"
              :me="me"
              :count="e.locked_count"
              :now="now"
            />
          </td>
        </tr>
      </tbody>
    </table>
  </div>
  <p v-else :class="styles.empty">This folder is empty.</p>
</template>

<script setup lang="ts">
import { useId } from 'vue'
import PynEmptyState from './PynEmptyState.vue'
import styles from '../styles/PynDashboardNotices.module.scss'
import { formatAgo } from '../utils/ago'
import { formatDateTime } from '../utils/datetime'
import type { Announcement } from '../types/dashboard.types'

withDefaults(
  defineProps<{
    /** Newest first. */
    announcements: Announcement[]
    heading?: string
    now?: Date
    viewAllHref?: string
    viewAllLabel?: string
    max?: number
  }>(),
  { heading: 'Latest from this instance', viewAllLabel: 'View all', max: 4 },
)
const emit = defineEmits<{ viewAll: [event: MouseEvent] }>()
const id = useId()
</script>

<template>
  <section :class="styles.panel" :aria-labelledby="id">
    <h2 :id="id" :class="styles.heading">{{ heading }}</h2>
    <ol v-if="announcements.length" :class="styles.list">
      <li v-for="a in announcements.slice(0, max)" :key="a.id" :class="styles.item" data-notice>
        <span :class="styles.time"
          ><time :datetime="a.created_at" :title="formatDateTime(a.created_at)">{{
            formatAgo(a.created_at, now ?? new Date())
          }}</time>
          · {{ a.created_by }}</span
        >
        <a v-if="a.link" :href="a.link" :class="styles.title" rel="noopener noreferrer">{{
          a.title
        }}</a>
        <span v-else :class="styles.plain">{{ a.title }}</span>
      </li>
    </ol>
    <PynEmptyState
      v-else
      compact
      :heading-level="3"
      title="Nothing new"
      description="Announcements from the instance administrators show up here."
    />
    <a
      v-if="viewAllHref"
      :href="viewAllHref"
      :class="styles.viewAll"
      @click="emit('viewAll', $event)"
      >{{ viewAllLabel }} →</a
    >
  </section>
</template>

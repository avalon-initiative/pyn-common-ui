<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { computed, useId } from 'vue'
import PynEmptyState from './PynEmptyState.vue'
import PynPerson from './PynPerson.vue'
import styles from '../styles/PynDashboardNotices.module.scss'
import { useT } from '../state/i18n.state'
import { isWebLink } from '../state/profile.state'
import { formatAgo } from '../utils/ago'
import { formatDateTime } from '../utils/datetime'
import type { Announcement } from '../types/dashboard.types'

const props = withDefaults(
  defineProps<{
    /** Newest first. */
    announcements: Announcement[]
    heading?: string
    now?: Date
    viewAllHref?: string
    viewAllLabel?: string
    max?: number
    loading?: boolean
    /** Replaces the list and is announced, with a Try again button that emits `retry`. */
    error?: string
    /** The announcement page each title links to (clicks emit `open`); without it, titles link to `link`. */
    announcementHref?: (announcement: Announcement) => string
  }>(),
  { viewAllLabel: 'View all', max: 4 },
)
const emit = defineEmits<{
  retry: []
  viewAll: [event: MouseEvent]
  open: [announcement: Announcement, event: MouseEvent]
}>()
const id = useId()
const { t } = useT()
const title = computed(() => props.heading ?? t('dashboardNotices.heading'))
</script>

<template>
  <section :class="styles.panel" :aria-labelledby="id" :aria-busy="loading || undefined">
    <h2 :id="id" :class="styles.heading">{{ title }}</h2>
    <p v-if="loading" :class="styles.status" role="status">Loading…</p>
    <div v-else-if="error" :class="styles.errorBox">
      <p :class="styles.error" role="alert">{{ error }}</p>
      <button type="button" :class="styles.retry" @click="emit('retry')">Try again</button>
    </div>
    <ol v-else-if="announcements.length" :class="styles.list">
      <li v-for="a in announcements.slice(0, max)" :key="a.id" :class="styles.item" data-notice>
        <span :class="styles.time"
          ><time :datetime="a.created_at" :title="formatDateTime(a.created_at)">{{
            formatAgo(a.created_at, now ?? new Date())
          }}</time>
          · <PynPerson :name="a.created_by"
        /></span>
        <a
          v-if="announcementHref"
          :href="announcementHref(a)"
          :class="styles.title"
          data-notice-title
          @click="emit('open', a, $event)"
          >{{ a.title }}</a
        >
        <a
          v-else-if="a.link && isWebLink(a.link)"
          :href="a.link"
          :class="styles.title"
          rel="noopener noreferrer"
          >{{ a.title }}</a
        >
        <span v-else :class="styles.plain">{{ a.title }}</span>
        <p v-if="a.excerpt" :class="styles.excerpt" data-notice-excerpt>{{ a.excerpt }}</p>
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

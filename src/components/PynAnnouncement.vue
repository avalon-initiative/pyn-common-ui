<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import PynIcon from './PynIcon.vue'
import PynLoading from './PynLoading.vue'
import PynMarkdown from './PynMarkdown.vue'
import PynViewError from './PynViewError.vue'
import PynPerson from './PynPerson.vue'
import styles from '../styles/PynAnnouncement.module.scss'
import { expiryText } from '../state/announcement.state'
import { isWebLink } from '../state/profile.state'
import { formatAgo } from '../utils/ago'
import { formatDateTime } from '../utils/datetime'
import type { Announcement } from '../types/dashboard.types'

withDefaults(
  defineProps<{
    /** Read by id, so `body` is filled in. */
    announcement?: Announcement | null
    now?: Date
    loading?: boolean
    /** Replaces the announcement. */
    error?: string
    /** A link above the title; clicks emit `back`. */
    backHref?: string
    backLabel?: string
  }>(),
  { backLabel: 'All announcements' },
)
const emit = defineEmits<{ back: [event: MouseEvent] }>()
</script>

<template>
  <article :class="styles.page" data-announcement-page>
    <a v-if="backHref" :href="backHref" :class="styles.back" @click="emit('back', $event)"
      ><PynIcon name="arrow-left" :class="styles.icon" />{{ backLabel }}</a
    >
    <PynLoading v-if="loading" variant="block" label="Loading announcement" />
    <PynViewError v-else-if="error">{{ error }}</PynViewError>
    <template v-else-if="announcement">
      <header :class="styles.header">
        <h1 :class="styles.title">
          {{ announcement.title }}
          <span v-if="announcement.expired" :class="styles.expired" data-expired>Expired</span>
        </h1>
        <p :class="styles.meta">
          Posted by
          <strong :class="styles.author"><PynPerson :name="announcement.created_by" /></strong>
          <time
            :datetime="announcement.created_at"
            :title="formatDateTime(announcement.created_at)"
            >{{ formatAgo(announcement.created_at, now ?? new Date()) }}</time
          >
          <template v-if="announcement.expires_at">
            ·
            <time :datetime="announcement.expires_at" data-expiry>{{
              expiryText(announcement)
            }}</time>
          </template>
        </p>
      </header>
      <div v-if="announcement.body?.trim()" :class="styles.body">
        <PynMarkdown :source="announcement.body" />
      </div>
      <p v-if="announcement.link && isWebLink(announcement.link)" :class="styles.link">
        <PynIcon name="link" :class="styles.icon" />
        <a
          :href="announcement.link"
          :class="styles.external"
          target="_blank"
          rel="noopener noreferrer"
          data-announcement-link
          >{{ announcement.link }}</a
        >
      </p>
    </template>
  </article>
</template>

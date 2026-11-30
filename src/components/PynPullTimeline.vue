<script setup lang="ts">
import { computed } from 'vue'
import PynIcon from './PynIcon.vue'
import PynMarkdown from './PynMarkdown.vue'
import PynPerson from './PynPerson.vue'
import styles from '../styles/PynPullTimeline.module.scss'
import { eventLine } from '../state/review.state'
import { formatAgo } from '../utils/ago'
import { inCommentOrder } from '../utils/comment-order'
import type { CommentOrder, PullEvent } from '../types/pull-request.types'

const props = defineProps<{
  /** Oldest first; `order` decides how they show. */
  events: PullEvent[]
  owner: string
  name: string
  now?: Date
  /** Comments with an edit button, which emits `edit` with the id. */
  editableIds?: string[]
  /** The comment whose body the `editor` slot replaces. */
  editingId?: string
  order?: CommentOrder
  /** Keeps the first event (the description) on top in either order. */
  pinFirst?: boolean
}>()
const emit = defineEmits<{ edit: [id: string] }>()

const shown = computed(() => inCommentOrder(props.events, props.order, props.pinFirst ? 1 : 0))

// A review with a body reads as a comment card; a dismissal's message sits under its line.
const isCard = (e: PullEvent) => e.kind === 'comment' || (e.kind === 'reviewed' && !!e.body?.trim())
</script>

<template>
  <ol :class="styles.timeline" aria-label="Timeline" :data-order="order ?? 'oldest_first'">
    <li v-for="e in shown" :key="e.id" :data-kind="e.kind">
      <article v-if="isCard(e)" :class="styles.comment" :data-review-state="e.review_state">
        <header :class="styles.head">
          <span :class="styles.who"
            ><PynIcon
              v-if="e.kind === 'reviewed'"
              :name="eventLine(e).icon"
              :class="styles.verdict"
            /><strong><PynPerson :name="e.actor.user" :identity="e.actor" /></strong>
            {{ eventLine(e).verb }} {{ formatAgo(e.at, now ?? new Date()) }}</span
          >
          <button
            v-if="editableIds?.includes(e.id) && editingId !== e.id"
            type="button"
            :class="styles.edit"
            aria-label="Edit"
            title="Edit"
            data-edit
            @click="emit('edit', e.id)"
          >
            <PynIcon name="edit" />
          </button>
        </header>
        <div v-if="editingId === e.id" :class="styles.body"><slot name="editor" :event="e" /></div>
        <div v-else :class="styles.body">
          <PynMarkdown v-if="e.body?.trim()" :source="e.body" :owner="owner" :name="name" />
          <p v-else :class="styles.none">No description provided.</p>
        </div>
      </article>
      <template v-else>
        <p :class="styles.event" :data-review-state="e.review_state">
          <PynIcon :name="eventLine(e).icon" :class="styles.mark" />
          <span
            ><strong><PynPerson :name="e.actor.user" :identity="e.actor" /></strong>
            {{ eventLine(e).verb }} {{ formatAgo(e.at, now ?? new Date()) }}</span
          >
        </p>
        <blockquote
          v-if="e.kind === 'review_dismissed' && e.body?.trim()"
          :class="styles.message"
          data-dismiss-message
        >
          {{ e.body }}
        </blockquote>
      </template>
    </li>
  </ol>
</template>

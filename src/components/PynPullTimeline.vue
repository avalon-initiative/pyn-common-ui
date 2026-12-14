<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { computed } from 'vue'
import PynIcon from './PynIcon.vue'
import PynLoadMore from './PynLoadMore.vue'
import PynMarkdown from './PynMarkdown.vue'
import PynPerson from './PynPerson.vue'
import styles from '../styles/PynPullTimeline.module.scss'
import { eventLine, reviewComments, threadAnchor } from '../state/review.state'
import { formatAgo } from '../utils/ago'
import { gapInCommentOrder, inCommentOrder } from '../utils/comment-order'
import type { DiffLine } from '../types/diff.types'
import type { CommentOrder, PullEvent, PullThread } from '../types/pull-request.types'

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
  /** Events are missing at `moreAt`; shows "Load more" there, which emits `more`. */
  hasMore?: boolean
  /** The missing events go before `events[moreAt]`; defaults to the end (after the newest loaded). */
  moreAt?: number
  /** How many events are missing, when known. */
  hiddenCount?: number
  /** The missing events are loading. */
  busy?: boolean
  /** Line threads; each review lists the comments submitted with it. */
  threads?: PullThread[]
  /** The pull request's own path; with it each line comment links to its thread on `/files`. */
  basePath?: string
  /** Diff lines shown above a line comment, by thread id; see `threadContext`. */
  context?: Record<number, DiffLine[]>
}>()
/** `more` asks for the missing events that follow `events[moreAt - 1]`, oldest first. */
const emit = defineEmits<{ edit: [id: string]; more: [] }>()

// `null` marks where the missing events go.
const shown = computed<(PullEvent | null)[]>(() => {
  const pinned = props.pinFirst ? 1 : 0
  const rows: (PullEvent | null)[] = inCommentOrder(props.events, props.order, pinned)
  if (props.hasMore) {
    const n = props.events.length
    rows.splice(gapInCommentOrder(n, props.moreAt ?? n, props.order, pinned), 0, null)
  }
  return rows
})
const moreLabel = computed(() =>
  props.hiddenCount ? `Load ${props.hiddenCount} more` : 'Load more',
)

// A review with a body reads as a comment card; a dismissal's message sits under its line.
const isCard = (e: PullEvent) => e.kind === 'comment' || (e.kind === 'reviewed' && !!e.body?.trim())

const lineComments = computed(
  () =>
    new Map(
      props.events
        .filter((e) => e.kind === 'reviewed')
        .map((e) => [e.id, reviewComments(props.threads, e.review)]),
    ),
)
const where = (t: PullThread) =>
  `${t.path}, ${t.side === 'left' ? 'base' : 'head'} line ${t.line ?? t.original_line}`
const sign = (l: DiffLine) => (l.kind === 'add' ? '+' : l.kind === 'delete' ? '−' : ' ')
</script>

<template>
  <ol :class="styles.timeline" aria-label="Timeline" :data-order="order ?? 'oldest_first'">
    <template v-for="e in shown" :key="e?.id ?? 'more'">
      <li v-if="!e" :class="styles.gap" data-kind="more">
        <PynLoadMore :busy="busy" :label="moreLabel" @more="emit('more')" />
      </li>
      <li v-else :data-kind="e.kind">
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
          <div v-if="editingId === e.id" :class="styles.body">
            <slot name="editor" :event="e" />
          </div>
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
        <ul
          v-if="lineComments.get(e.id)?.length"
          :class="styles.lineComments"
          :aria-label="`Line comments from ${e.actor.user}'s review`"
        >
          <li
            v-for="{ thread, comment } in lineComments.get(e.id)"
            :key="comment.id"
            :class="styles.lineComment"
            data-line-comment
          >
            <p :class="styles.where">
              <a
                v-if="basePath"
                :href="`${basePath}/files#${threadAnchor(thread.id)}`"
                :class="styles.path"
                >{{ where(thread) }}</a
              >
              <span v-else :class="styles.path">{{ where(thread) }}</span>
              <span v-if="thread.outdated" :class="styles.outdated" data-outdated-label
                >Outdated</span
              >
            </p>
            <div v-if="context?.[thread.id]?.length" :class="styles.context" data-context>
              <div v-for="(l, i) in context[thread.id]" :key="i" :data-line-kind="l.kind">
                <span :class="styles.number">{{ thread.side === 'left' ? l.oldNo : l.newNo }}</span>
                <span :class="styles.sign">{{ sign(l) }}</span>
                <code>{{ l.text }}</code>
              </div>
            </div>
            <PynMarkdown :class="styles.body" :source="comment.body" :owner="owner" :name="name" />
          </li>
        </ul>
      </li>
    </template>
  </ol>
</template>

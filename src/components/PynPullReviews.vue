<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { computed, watch } from 'vue'
import PynConfirmDialog from './PynConfirmDialog.vue'
import PynIcon from './PynIcon.vue'
import PynPerson from './PynPerson.vue'
import PynTextArea from './PynTextArea.vue'
import styles from '../styles/PynPullReviews.module.scss'
import { REVIEW_ICON, reviewSummary, reviewerRows } from '../state/review.state'
import { formatAgo } from '../utils/ago'
import type { PullReviewStatus, PullReviewer } from '../types/pull-request.types'

const props = defineProps<{
  status: PullReviewStatus
  now?: Date
  /** Offers Dismiss on approvals and requests for changes. */
  canDismiss?: boolean
  busy?: boolean
  error?: string
}>()
/** The review whose dismiss dialog is open; set it to null after a successful dismiss. */
const dismissing = defineModel<number | null>('dismissing', { default: null })
const emit = defineEmits<{ dismiss: [{ review: number; message: string }] }>()

const summary = computed(() => reviewSummary(props.status))
const rows = computed(() => reviewerRows(props.status))
const reviewOf = (id: number | null) =>
  props.status.reviewers.find((r) => r.review === id) as PullReviewer | undefined
const target = computed(() => reviewOf(dismissing.value))
/** The dismiss message typed so far; an app that binds it can tell unsent text from none. */
const message = defineModel<string>('message', { default: '' })
watch(dismissing, () => (message.value = ''))

const LABEL = {
  requested: 'Awaiting review',
  comment: 'Commented',
  approve: 'Approved',
  request_changes: 'Requested changes',
}
const ICON = { ...REVIEW_ICON, requested: 'circle' }
const TONE_ICON = {
  success: 'check-circle',
  attention: 'alert',
  danger: 'file-diff',
  neutral: 'eye',
}
const dismissible = (state: string) =>
  props.canDismiss && (state === 'approve' || state === 'request_changes')
const confirm = () =>
  dismissing.value != null &&
  message.value.trim() &&
  emit('dismiss', { review: dismissing.value, message: message.value.trim() })
</script>

<template>
  <section :class="styles.box" :data-tone="summary.tone" aria-label="Reviews">
    <div :class="styles.head">
      <span :class="styles.icon" aria-hidden="true"
        ><PynIcon :name="TONE_ICON[summary.tone]"
      /></span>
      <div :class="styles.status">
        <h2 :class="styles.title" data-review-title>{{ summary.title }}</h2>
        <p :class="styles.text">{{ summary.text }}</p>
      </div>
    </div>
    <p v-if="error && dismissing == null" :class="styles.error" role="alert">{{ error }}</p>
    <ul v-if="rows.length" :class="styles.list" aria-label="Reviewers">
      <li
        v-for="r in rows"
        :key="r.reviewer.user"
        :class="styles.row"
        :data-reviewer="r.reviewer.user"
        :data-state="r.state"
      >
        <PynIcon :name="ICON[r.state]" :class="styles.mark" />
        <strong
          ><PynPerson :name="r.reviewer.user" :identity="r.reviewer" avatar size="sm"
        /></strong>
        <span :class="styles.state">{{ LABEL[r.state] }}</span>
        <span v-if="r.standing" :class="styles.state" data-standing
          >(still {{ LABEL[r.standing].toLowerCase() }})</span
        >
        <span v-if="r.stale" :class="styles.stale" data-stale>on an earlier commit</span>
        <button
          v-if="dismissible(r.standing ?? r.state) && r.review != null"
          type="button"
          :class="styles.dismiss"
          :disabled="busy"
          :aria-label="`Dismiss the review of ${r.reviewer.user}`"
          data-dismiss
          @click="dismissing = r.review!"
        >
          Dismiss
        </button>
      </li>
    </ul>
    <p v-if="status.unresolved_threads" :class="styles.threads" data-unresolved>
      <PynIcon name="comment" :class="styles.mark" />
      {{ status.unresolved_threads }} unresolved
      {{ status.unresolved_threads === 1 ? 'conversation' : 'conversations' }}
    </p>
    <PynConfirmDialog
      :open="dismissing != null"
      title="Dismiss review"
      confirm-label="Dismiss review"
      danger
      :busy="busy"
      :error="error"
      :confirm-disabled="!message.trim()"
      @close="dismissing = null"
      @confirm="confirm"
    >
      <p :class="styles.dialogText">
        The review of {{ target?.reviewer.user ?? 'this reviewer' }}
        {{ target ? `from ${formatAgo(target.submitted_at, now ?? new Date())}` : '' }} will no
        longer count toward the merge.
      </p>
      <PynTextArea v-model="message" label="Message" :rows="3" required />
    </PynConfirmDialog>
  </section>
</template>

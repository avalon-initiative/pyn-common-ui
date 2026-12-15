<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { computed, ref, useId, type Ref } from 'vue'
import PynIcon from './PynIcon.vue'
import PynTextArea from './PynTextArea.vue'
import styles from '../styles/PynReviewForm.module.scss'
import { useReveal } from '../state/reveal.state'
import { REVIEW_VERDICTS } from '../state/review.state'
import type { PullReviewSubmit, PullReviewVerdict } from '../types/pull-request.types'

const props = defineProps<{
  /** Offers Approve and Request changes; without it only Comment is offered. */
  canApprove?: boolean
  /** Why Approve and Request changes are off, such as being the author. */
  approveNote?: string
  /** Line comments held for this review; they go with it. */
  pending?: number
  busy?: boolean
  error?: string
}>()
const emit = defineEmits<{ submit: [PullReviewSubmit]; cancel: [] }>()
/** Form open; "Review changes" shows while closed. The app closes it after a success. */
const adding = defineModel<boolean>('adding', { default: false })

const id = useId()
/** The summary typed so far and the chosen outcome; an app that binds them can tell unsent text from none. */
const body = defineModel<string>('body', { default: '' })
const verdict = defineModel<PullReviewVerdict>('verdict', { default: 'comment' })
const area = ref<InstanceType<typeof PynTextArea> | null>(null)
const button = ref<HTMLButtonElement | null>(null)
// The text area exposes focus(), which is all useReveal calls.
useReveal(adding, area as unknown as Ref<HTMLElement | null>, button, () => {
  body.value = ''
  verdict.value = 'comment'
})

// A request for changes needs a body, as does a comment without line comments.
const needsBody = computed(
  () => verdict.value === 'request_changes' || (verdict.value === 'comment' && !props.pending),
)
const canSubmit = computed(() => !props.busy && (!needsBody.value || !!body.value.trim()))
const options = computed(() =>
  REVIEW_VERDICTS.map((v) => ({ ...v, disabled: v.id !== 'comment' && !props.canApprove })),
)

function submit() {
  if (canSubmit.value) emit('submit', { state: verdict.value, body: body.value.trim() })
}
function cancel() {
  adding.value = false
  emit('cancel')
}
</script>

<template>
  <div :class="styles.wrap">
    <button
      v-if="!adding"
      ref="button"
      type="button"
      :class="styles.open"
      data-review-open
      @click="adding = true"
    >
      <PynIcon name="eye" />Review changes<span v-if="pending" :class="styles.count" data-pending>{{
        pending
      }}</span>
    </button>
    <form
      v-else
      :class="styles.form"
      :aria-labelledby="`${id}-title`"
      data-review-form
      @submit.prevent="submit"
    >
      <h2 :id="`${id}-title`" :class="styles.title">Finish Your Review</h2>
      <PynTextArea
        ref="area"
        v-model="body"
        label="Review summary"
        hide-label
        placeholder="Leave a comment"
        help="Markdown is supported."
        :rows="4"
        :disabled="busy"
        @submit="submit"
      />
      <p v-if="pending" :class="styles.note" data-pending-note>
        {{ pending }} pending line {{ pending === 1 ? 'comment' : 'comments' }} will be submitted
        with this review.
      </p>
      <fieldset :class="styles.verdicts">
        <legend :class="styles.legend">Review outcome</legend>
        <label
          v-for="o in options"
          :key="o.id"
          :class="styles.verdict"
          :data-disabled="o.disabled || undefined"
        >
          <input
            v-model="verdict"
            type="radio"
            :name="`${id}-verdict`"
            :value="o.id"
            :disabled="o.disabled || busy"
            :aria-describedby="`${id}-${o.id}`"
          />
          <span>
            <strong>{{ o.label }}</strong>
            <span :id="`${id}-${o.id}`" :class="styles.help">{{ o.help }}</span>
          </span>
        </label>
        <p v-if="!canApprove && approveNote" :class="styles.note" data-approve-note>
          {{ approveNote }}
        </p>
      </fieldset>
      <p v-if="error" :class="styles.error" role="alert">{{ error }}</p>
      <div :class="styles.actions">
        <button type="button" :class="styles.button" :disabled="busy" data-cancel @click="cancel">
          Cancel
        </button>
        <button type="submit" :class="styles.submit" :disabled="!canSubmit" data-submit>
          {{ busy ? 'Submitting…' : 'Submit review' }}
        </button>
      </div>
    </form>
  </div>
</template>

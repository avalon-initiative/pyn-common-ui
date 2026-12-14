<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import styles from '../styles/PynDiffPending.module.scss'
import type { PullLineComment } from '../types/pull-request.types'

defineProps<{
  comment: PullLineComment
  /** Shows the path and line, for a comment the diff no longer shows. */
  showLine?: boolean
}>()
const emit = defineEmits<{ discard: [] }>()
</script>

<template>
  <article :class="styles.pending" data-pending>
    <p :class="styles.head">
      <span :class="styles.label">Pending</span>
      <span v-if="showLine" :class="styles.where" data-where
        >{{ comment.path }}, {{ comment.side === 'left' ? 'base' : 'head' }} line
        {{ comment.line }}: not in the diff any more</span
      >
      <button
        type="button"
        :class="styles.discard"
        :aria-label="`Remove the pending comment on ${comment.path} line ${comment.line}`"
        data-discard
        @click="emit('discard')"
      >
        Remove
      </button>
    </p>
    <p :class="styles.body">{{ comment.body }}</p>
  </article>
</template>

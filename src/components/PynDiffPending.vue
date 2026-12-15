<script setup lang="ts">
import styles from '../styles/PynDiffPending.module.scss'
import { useT } from '../state/i18n.state'
import type { PullLineComment } from '../types/pull-request.types'

defineProps<{
  comment: PullLineComment
  /** Shows the path and line, for a comment the diff no longer shows. */
  showLine?: boolean
}>()
const emit = defineEmits<{ discard: [] }>()
const { t } = useT()
</script>

<template>
  <article :class="styles.pending" data-pending>
    <p :class="styles.head">
      <span :class="styles.label">{{ t('diffPending.label') }}</span>
      <span v-if="showLine" :class="styles.where" data-where>{{
        t('diffPending.where', {
          path: comment.path,
          side: comment.side === 'left' ? t('diffPending.base') : t('diffPending.head'),
          line: comment.line,
        })
      }}</span>
      <button
        type="button"
        :class="styles.discard"
        :aria-label="t('diffPending.removeLabel', { path: comment.path, line: comment.line })"
        data-discard
        @click="emit('discard')"
      >
        {{ t('diffPending.remove') }}
      </button>
    </p>
    <p :class="styles.body">{{ comment.body }}</p>
  </article>
</template>

<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { ref, useId, watch } from 'vue'
import styles from '../styles/PynCommentOrder.module.scss'
import type { CommentOrder } from '../types/pull-request.types'

const props = defineProps<{
  order?: CommentOrder
  busy?: boolean
  error?: string
}>()
const emit = defineEmits<{ change: [CommentOrder] }>()

const id = useId()
const choices: { value: CommentOrder; label: string; help: string }[] = [
  { value: 'oldest_first', label: 'Oldest first', help: 'Read a conversation from the start.' },
  { value: 'newest_first', label: 'Newest first', help: 'See the latest reply at the top.' },
]

// Follows the server state and snaps back to it when a change is refused.
const selected = ref<CommentOrder>(props.order ?? 'oldest_first')
watch(
  () => [props.order, props.error],
  () => (selected.value = props.order ?? 'oldest_first'),
)

function choose(value: CommentOrder) {
  selected.value = value
  if (value !== (props.order ?? 'oldest_first')) emit('change', value)
}
</script>

<template>
  <section :class="styles.page" :aria-labelledby="`${id}-title`" :aria-busy="busy || undefined">
    <h2 :id="`${id}-title`" :class="styles.heading">Comment order</h2>
    <p :id="`${id}-help`" :class="styles.note">
      How pull request conversations and line comment threads list their comments. The description
      stays on top.
    </p>
    <fieldset :class="styles.group" :disabled="busy" :aria-describedby="`${id}-help`">
      <legend :class="styles.legend">Show comments</legend>
      <label v-for="c in choices" :key="c.value" :class="styles.choice">
        <input
          type="radio"
          :name="`${id}-order`"
          :value="c.value"
          :checked="selected === c.value"
          :class="styles.radio"
          @change="choose(c.value)"
        />
        <span
          >{{ c.label }}<small :class="styles.help">{{ c.help }}</small></span
        >
      </label>
    </fieldset>
    <p v-if="busy" :class="styles.note" role="status">Saving…</p>
    <p v-if="error" :class="styles.error" role="alert">{{ error }}</p>
  </section>
</template>

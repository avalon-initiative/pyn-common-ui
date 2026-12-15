<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import styles from '../styles/PynCommentOrder.module.scss'
import { useT } from '../state/i18n.state'
import type { CommentOrder } from '../types/pull-request.types'

const props = defineProps<{
  order?: CommentOrder
  busy?: boolean
  error?: string
}>()
const emit = defineEmits<{ change: [CommentOrder] }>()

const id = useId()
const { t } = useT()
const choices = computed<{ value: CommentOrder; label: string; help: string }[]>(() => [
  {
    value: 'oldest_first',
    label: t('commentOrder.oldestFirst.label'),
    help: t('commentOrder.oldestFirst.help'),
  },
  {
    value: 'newest_first',
    label: t('commentOrder.newestFirst.label'),
    help: t('commentOrder.newestFirst.help'),
  },
])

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
    <h2 :id="`${id}-title`" :class="styles.heading">{{ t('commentOrder.heading') }}</h2>
    <p :id="`${id}-help`" :class="styles.note">
      {{ t('commentOrder.note') }}
    </p>
    <fieldset :class="styles.group" :disabled="busy" :aria-describedby="`${id}-help`">
      <legend :class="styles.legend">{{ t('commentOrder.legend') }}</legend>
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
    <p v-if="busy" :class="styles.note" role="status">{{ t('commentOrder.saving') }}</p>
    <p v-if="error" :class="styles.error" role="alert">{{ error }}</p>
  </section>
</template>

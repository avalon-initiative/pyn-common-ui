<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import PynButton from './PynButton.vue'
import styles from '../styles/PynLoadMore.module.scss'

withDefaults(
  defineProps<{
    /** A further page is loading: the button is disabled and reads "Loading…". */
    busy?: boolean
    label?: string
  }>(),
  { label: 'Load more' },
)
const emit = defineEmits<{ more: [] }>()
</script>

<template>
  <div :class="styles.more" data-load-more>
    <PynButton
      :label="busy ? 'Loading…' : label"
      variant="secondary"
      :disabled="busy"
      :aria-busy="busy || undefined"
      @click="emit('more')"
    />
    <span :class="styles.hidden" role="status">{{ busy ? 'Loading more' : '' }}</span>
  </div>
</template>

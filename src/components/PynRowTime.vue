<script setup lang="ts">
import { formatDateTime } from '../utils/datetime'
import type { RowTime } from '../state/files.state'

defineProps<{ time?: RowTime | null }>()
</script>

<template>
  <time
    v-if="time"
    :datetime="time.datetime"
    :title="(time.lease ? 'Lock ends ' : '') + formatDateTime(time.datetime)"
    :data-lease="time.lease || undefined"
    >{{ time.text }}</time
  >
</template>

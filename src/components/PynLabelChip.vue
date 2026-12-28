<script setup lang="ts">
import { computed } from 'vue'
import styles from '../styles/PynLabelChip.module.scss'
import { labelColors } from '../state/issue.state'

const props = defineProps<{
  name: string
  /** `#rgb` or `#rrggbb`, with or without `#`; anything else draws a neutral chip. */
  color?: string
  /** Shown as a tooltip. */
  description?: string | null
  href?: string
}>()

const colors = computed(() => labelColors(props.color))
</script>

<template>
  <component
    :is="href ? 'a' : 'span'"
    :href="href"
    :class="[styles.chip, !colors && styles.neutral]"
    :style="colors"
    :title="description || undefined"
    data-label-chip
    >{{ name }}</component
  >
</template>

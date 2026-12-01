<script setup lang="ts">
import { computed } from 'vue'
import styles from '../styles/PynLogo.module.scss'
import { logoSources } from '../state/logo.state'
import type { LogoLayout, LogoTone, LogoVariant } from '../types/logo.types'

const props = withDefaults(
  defineProps<{
    variant?: LogoVariant
    /** Wordmark beside or below the mark; `full` only. */
    layout?: LogoLayout
    /** Height: a number is pixels, a string any CSS length. */
    size?: number | string
    /** Simplified mark without the wordmark, for small sizes. */
    compact?: boolean
    tone?: LogoTone
    /** Hidden from assistive technology, for a logo next to a visible name. */
    decorative?: boolean
  }>(),
  { variant: 'mark', layout: 'horizontal', size: 32, compact: false, tone: 'auto' },
)

const sources = computed(() => logoSources(props.variant, props.layout, props.tone, props.compact))
const height = computed(() => (typeof props.size === 'number' ? `${props.size}px` : props.size))
</script>

<template>
  <span
    :class="styles.logo"
    :role="decorative ? undefined : 'img'"
    :aria-label="decorative ? undefined : 'PYN'"
    :aria-hidden="decorative ? 'true' : undefined"
    :data-variant="variant"
  >
    <img
      v-for="s in sources"
      :key="s.src"
      :src="s.src"
      alt=""
      :class="[styles.image, s.tone && styles[s.tone]]"
      :style="{ height }"
      :data-tone="s.tone"
    />
  </span>
</template>

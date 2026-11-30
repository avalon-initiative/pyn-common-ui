<script setup lang="ts">
import styles from '../styles/PynCardGrid.module.scss'

withDefaults(
  defineProps<{
    /** Columns on wide screens; the grid collapses to fewer on narrow ones. */
    columns?: 2 | 3
    /** `ul` or `ol` for a list of cards; each child must then be an `li`. */
    as?: 'div' | 'ul' | 'ol'
  }>(),
  { columns: 3, as: 'div' },
)
</script>

<template>
  <component :is="as" :class="[styles.grid, styles[`cols${columns}`]]" :data-columns="columns">
    <slot />
  </component>
</template>

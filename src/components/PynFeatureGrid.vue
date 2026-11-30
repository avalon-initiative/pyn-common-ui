<script setup lang="ts">
import PynCardGrid from './PynCardGrid.vue'
import PynIcon from './PynIcon.vue'
import styles from '../styles/PynFeatureGrid.module.scss'
import type { FeatureItem, PublicHeadingLevel } from '../types/public-page.types'

withDefaults(
  defineProps<{
    items: FeatureItem[]
    headingLevel?: PublicHeadingLevel
    columns?: 2 | 3
    /** Label on a feature marked `later`. */
    laterLabel?: string
  }>(),
  { headingLevel: 3, columns: 3, laterLabel: 'Coming later' },
)
</script>

<template>
  <PynCardGrid as="ul" :columns="columns">
    <li
      v-for="item in items"
      :key="item.title"
      :class="[styles.card, item.later && styles.later]"
      :data-later="item.later || undefined"
    >
      <span v-if="item.icon" :class="styles.icon"><PynIcon :name="item.icon" /></span>
      <div :class="styles.head">
        <component :is="`h${headingLevel}`" :class="styles.title">{{ item.title }}</component>
        <span v-if="item.later" :class="styles.tag">{{ laterLabel }}</span>
      </div>
      <p :class="styles.body">{{ item.body }}</p>
    </li>
  </PynCardGrid>
</template>

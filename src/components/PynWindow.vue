<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import PynTabs from './PynTabs.vue'
import styles from '../styles/PynWindow.module.scss'
import type { TabItem } from '../types/tabs.types'

withDefaults(
  defineProps<{
    /** Plain title text; the `title` slot replaces it. */
    heading?: string
    /** A tab strip under the header. */
    tabs?: TabItem[]
    /** Accessible name of the tab strip's navigation. */
    tabsLabel?: string
  }>(),
  { tabs: () => [], tabsLabel: 'Sections' },
)
</script>

<template>
  <div :class="styles.window">
    <div v-if="heading || $slots.title || $slots.actions" :class="styles.head">
      <div v-if="heading || $slots.title" :class="styles.title">
        <slot name="title">{{ heading }}</slot>
      </div>
      <div v-if="$slots.actions" :class="styles.actions"><slot name="actions" /></div>
    </div>
    <PynTabs v-if="tabs.length" :items="tabs" :label="tabsLabel" :class="styles.tabs" />
    <div :class="styles.body"><slot /></div>
  </div>
</template>

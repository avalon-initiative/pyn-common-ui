<script setup lang="ts">
import { computed, useId, useSlots } from 'vue'
import styles from '../styles/PynCard.module.scss'
import type { Mode } from '../types/lock.types'
import type { PublicHeadingLevel } from '../types/public-page.types'

const props = withDefaults(
  defineProps<{
    /** Card title; the `header` slot replaces it. */
    heading?: string
    headingLevel?: PublicHeadingLevel
    /** Top border in that mode's colour. */
    accent?: Mode
    /** `li` for a card inside a `PynCardGrid` list; `section` and `article` are named by the heading. */
    as?: 'div' | 'section' | 'article' | 'li'
  }>(),
  { headingLevel: 3, as: 'div' },
)
const slots = useSlots()
const id = useId()
const hasHeader = computed(() => !!props.heading || !!slots.header)
const named = computed(() => (props.as === 'section' || props.as === 'article') && !!props.heading)
</script>

<template>
  <component
    :is="as"
    :class="[styles.card, accent && styles[accent]]"
    :data-accent="accent"
    :aria-labelledby="named ? id : undefined"
  >
    <header v-if="hasHeader" :class="styles.header">
      <slot name="header">
        <component :is="`h${headingLevel}`" :id="id" :class="styles.heading">{{
          heading
        }}</component>
      </slot>
    </header>
    <slot />
  </component>
</template>

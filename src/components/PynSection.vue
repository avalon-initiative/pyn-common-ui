<script setup lang="ts">
import { useId } from 'vue'
import PynPage from './PynPage.vue'
import styles from '../styles/PynSection.module.scss'
import type { PublicHeadingLevel } from '../types/public-page.types'

withDefaults(
  defineProps<{
    /** Plain heading text; the `heading` slot replaces it for rich markup. */
    heading?: string
    headingLevel?: PublicHeadingLevel
    eyebrow?: string
    lede?: string
    /** Centres the heading, eyebrow and lede. */
    center?: boolean
    /** A subtle background that sets the section apart from its neighbours. */
    subtle?: boolean
  }>(),
  { headingLevel: 2 },
)
const id = useId()
</script>

<template>
  <section
    :class="[styles.section, subtle && styles.subtle]"
    :aria-labelledby="heading || $slots.heading ? id : undefined"
  >
    <PynPage>
      <div
        v-if="heading || $slots.heading || eyebrow || lede"
        :class="[styles.intro, center && styles.center]"
      >
        <p v-if="eyebrow" :class="styles.eyebrow">{{ eyebrow }}</p>
        <component
          :is="`h${headingLevel}`"
          v-if="heading || $slots.heading"
          :id="id"
          :class="styles.heading"
        >
          <slot name="heading">{{ heading }}</slot>
        </component>
        <p v-if="lede" :class="styles.lede">{{ lede }}</p>
      </div>
      <slot />
      <div v-if="$slots.actions" :class="[styles.actions, center && styles.center]">
        <slot name="actions" />
      </div>
    </PynPage>
  </section>
</template>

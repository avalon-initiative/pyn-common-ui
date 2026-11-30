<script setup lang="ts">
import { useId } from 'vue'
import PynPage from './PynPage.vue'
import styles from '../styles/PynHero.module.scss'
import type { PublicHeadingLevel } from '../types/public-page.types'

withDefaults(
  defineProps<{
    /** Plain heading text; the `heading` slot replaces it, e.g. words coloured with `PynModeText`. */
    heading?: string
    headingLevel?: PublicHeadingLevel
    eyebrow?: string
    lede?: string
    /** Puts the media beside the text on wide screens instead of below it. */
    split?: boolean
    /** With `split`, puts the media first. */
    flip?: boolean
  }>(),
  { headingLevel: 1 },
)
const id = useId()
</script>

<template>
  <section :class="styles.hero" :aria-labelledby="id">
    <PynPage
      :class="[split && $slots.media && styles.split, split && flip && styles.flip]"
      :data-layout="split && $slots.media ? 'split' : 'stacked'"
    >
      <div :class="styles.text">
        <p v-if="eyebrow" :class="styles.eyebrow">{{ eyebrow }}</p>
        <component :is="`h${headingLevel}`" :id="id" :class="styles.heading">
          <slot name="heading">{{ heading }}</slot>
        </component>
        <p v-if="lede" :class="styles.lede">{{ lede }}</p>
        <div v-if="$slots.actions" :class="styles.actions"><slot name="actions" /></div>
        <div v-if="$slots.default" :class="styles.body"><slot /></div>
      </div>
      <div v-if="$slots.media" :class="styles.media"><slot name="media" /></div>
    </PynPage>
  </section>
</template>

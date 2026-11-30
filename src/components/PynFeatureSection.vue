<script setup lang="ts">
import { useId } from 'vue'
import PynPage from './PynPage.vue'
import styles from '../styles/PynFeatureSection.module.scss'
import type { PublicHeadingLevel } from '../types/public-page.types'

withDefaults(
  defineProps<{
    heading: string
    headingLevel?: PublicHeadingLevel
    eyebrow?: string
    lede?: string
    /** Puts the media first on wide screens. */
    flip?: boolean
  }>(),
  { headingLevel: 2 },
)
const id = useId()
</script>

<template>
  <section :class="styles.section" :aria-labelledby="id">
    <PynPage
      :class="[$slots.media && styles.split, flip && styles.flip]"
      :data-layout="$slots.media ? 'split' : 'single'"
    >
      <div :class="styles.text">
        <p v-if="eyebrow" :class="styles.eyebrow">{{ eyebrow }}</p>
        <component :is="`h${headingLevel}`" :id="id" :class="styles.heading">{{
          heading
        }}</component>
        <p v-if="lede" :class="styles.lede">{{ lede }}</p>
        <div v-if="$slots.default" :class="styles.body"><slot /></div>
        <div v-if="$slots.actions" :class="styles.actions"><slot name="actions" /></div>
      </div>
      <div v-if="$slots.media" :class="styles.media"><slot name="media" /></div>
    </PynPage>
  </section>
</template>

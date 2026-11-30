<script setup lang="ts">
import { useId } from 'vue'
import PynPage from './PynPage.vue'
import styles from '../styles/PynCallToAction.module.scss'
import type { PublicHeadingLevel } from '../types/public-page.types'

withDefaults(
  defineProps<{
    /** Plain heading text; the `heading` slot replaces it, e.g. words coloured with `PynModeText`. */
    heading?: string
    headingLevel?: PublicHeadingLevel
    lede?: string
  }>(),
  { headingLevel: 2 },
)
const id = useId()
</script>

<template>
  <section :class="styles.section" :aria-labelledby="id">
    <PynPage>
      <div :class="styles.panel">
        <component :is="`h${headingLevel}`" :id="id" :class="styles.heading">
          <slot name="heading">{{ heading }}</slot>
        </component>
        <p v-if="lede" :class="styles.lede">{{ lede }}</p>
        <div v-if="$slots.actions" :class="styles.actions"><slot name="actions" /></div>
      </div>
    </PynPage>
  </section>
</template>

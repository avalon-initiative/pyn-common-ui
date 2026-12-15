<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import PynIcon from './PynIcon.vue'
import styles from '../styles/PynRepoNotFound.module.scss'

withDefaults(
  defineProps<{
    /** Text of the second link; shown only with `backHref`. */
    backLabel?: string
    backHref?: string
    /** Text of the main link to `/`; for a visitor, such as "Go to the home page". */
    homeLabel?: string
  }>(),
  { homeLabel: 'Back to your repositories' },
)
</script>

<template>
  <section :class="styles.box" role="alert">
    <PynIcon name="search" :class="styles.icon" />
    <h2 :class="styles.heading">Page not found</h2>
    <p :class="styles.note">There is nothing here, or your account may not see it.</p>
    <div :class="styles.actions">
      <a href="/" :class="styles.link">{{ homeLabel }}</a>
      <a v-if="backHref" :href="backHref" :class="styles.extra" data-back>{{
        backLabel ?? 'Go back'
      }}</a>
      <span v-if="$slots.actions" :class="styles.slotted"><slot name="actions" /></span>
    </div>
  </section>
</template>

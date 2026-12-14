<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import PynDismissButton from './PynDismissButton.vue'
import styles from '../styles/PynBanner.module.scss'

withDefaults(
  defineProps<{
    /** Names the banner's region for screen readers. */
    regionLabel?: string
    /** Short badge before the text. */
    label?: string
    href?: string
    linkLabel?: string
    dismissible?: boolean
    dismissLabel?: string
  }>(),
  { regionLabel: 'Announcement', dismissLabel: 'Dismiss announcement' },
)
const emit = defineEmits<{ dismiss: [] }>()
</script>

<template>
  <div :class="styles.banner" role="region" :aria-label="regionLabel" data-site-banner>
    <p :class="styles.text">
      <span v-if="label" :class="styles.label">{{ label }}</span>
      <slot />
      <a v-if="href && linkLabel" :href="href" :class="styles.link">{{ linkLabel }}</a>
    </p>
    <PynDismissButton
      v-if="dismissible"
      :class="styles.dismiss"
      :label="dismissLabel"
      @click="emit('dismiss')"
    />
  </div>
</template>

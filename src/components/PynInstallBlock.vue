<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import PynChecklist from './PynChecklist.vue'
import PynCommandBlock from './PynCommandBlock.vue'
import PynFeatureSection from './PynFeatureSection.vue'
import styles from '../styles/PynInstallBlock.module.scss'
import type { PublicHeadingLevel } from '../types/public-page.types'

withDefaults(
  defineProps<{
    heading: string
    headingLevel?: PublicHeadingLevel
    eyebrow?: string
    lede?: string
    /** The install command lines; a `#` line is a comment and is not copied. */
    lines: string[]
    /** Accessible name of the command block; its copy button reads "Copy <label>". */
    label?: string
    /** Short facts shown as a check list under the command. */
    points?: string[]
  }>(),
  { headingLevel: 2, label: 'install command', points: () => [] },
)
const emit = defineEmits<{ copy: [text: string] }>()
</script>

<template>
  <PynFeatureSection
    :heading="heading"
    :heading-level="headingLevel"
    :eyebrow="eyebrow"
    :lede="lede"
    data-install
  >
    <div :class="styles.body">
      <PynCommandBlock :lines="lines" :label="label" prompt @copy="emit('copy', $event)" />
      <PynChecklist v-if="points.length" :items="points" />
      <slot />
    </div>
    <template v-if="$slots.actions" #actions><slot name="actions" /></template>
  </PynFeatureSection>
</template>

<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import PynCommandBlock from './PynCommandBlock.vue'
import styles from '../styles/PynWorkflowStrip.module.scss'
import type { PublicHeadingLevel, WorkflowStep } from '../types/public-page.types'

withDefaults(
  defineProps<{
    steps: WorkflowStep[]
    /** Accessible name of the step list. */
    label?: string
    headingLevel?: PublicHeadingLevel
  }>(),
  { label: 'Steps', headingLevel: 3 },
)
const emit = defineEmits<{ copy: [text: string, step: number] }>()
</script>

<template>
  <ol :class="styles.strip" :aria-label="label" :data-steps="steps.length">
    <li v-for="(step, i) in steps" :key="step.title" :class="styles.step">
      <div :class="styles.head">
        <span :class="styles.number" aria-hidden="true">{{ i + 1 }}</span>
        <component :is="`h${headingLevel}`" :class="styles.title">{{ step.title }}</component>
      </div>
      <p v-if="step.body" :class="styles.body">{{ step.body }}</p>
      <PynCommandBlock
        :class="styles.commands"
        :lines="step.lines"
        :label="`${step.title} commands`"
        prompt
        @copy="emit('copy', $event, i)"
      />
    </li>
  </ol>
</template>

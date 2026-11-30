<script setup lang="ts">
import { useId } from 'vue'
import styles from '../styles/PynSegmentedControl.module.scss'
import type { SegmentOption } from '../types/public-page.types'

const props = defineProps<{
  legend: string
  options: SegmentOption[]
  /** Shows the legend; it is always read by screen readers. */
  showLegend?: boolean
  /** Radio group name; generated when not given. */
  name?: string
}>()
const model = defineModel<string>()
const groupName = props.name ?? useId()
</script>

<template>
  <fieldset :class="styles.group">
    <legend :class="showLegend ? styles.legend : styles.hiddenLegend">{{ legend }}</legend>
    <span :class="styles.track">
      <label v-for="option in options" :key="option.value" :class="styles.option">
        <input
          v-model="model"
          type="radio"
          :name="groupName"
          :value="option.value"
          :class="styles.input"
        />
        <span :class="styles.segment">
          {{ option.label }}
          <span v-if="option.note" :class="styles.note">{{ option.note }}</span>
        </span>
      </label>
    </span>
  </fieldset>
</template>

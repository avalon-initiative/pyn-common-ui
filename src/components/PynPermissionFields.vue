<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { useId } from 'vue'
import styles from '../styles/PynPermissionFields.module.scss'
import { LEVEL_LABELS } from '../state/token.state'
import type { TokenLevel, TokenResource } from '../types/token.types'

defineProps<{
  /** The permissions on offer, one row each. */
  resources: TokenResource[]
  disabled?: boolean
}>()
/** The chosen level by resource; an empty string is no access. */
const levels = defineModel<Record<string, TokenLevel | ''>>({ required: true })

const id = useId()
</script>

<template>
  <div v-for="r in resources" :key="r.resource" :class="styles.permission">
    <label :for="`${id}-${r.resource}`">
      {{ r.label }}<small>{{ r.description }}</small>
    </label>
    <select
      v-if="r.resource !== 'metadata'"
      :id="`${id}-${r.resource}`"
      v-model="levels[r.resource]"
      :class="styles.input"
      :disabled="disabled"
    >
      <option value="">No access</option>
      <option v-for="l in r.levels" :key="l" :value="l">
        {{ l === 'read' && r.levels.length === 1 ? 'Read' : LEVEL_LABELS[l] }}
      </option>
    </select>
    <select v-else :id="`${id}-${r.resource}`" :class="styles.input" disabled>
      <option>Read</option>
    </select>
  </div>
</template>

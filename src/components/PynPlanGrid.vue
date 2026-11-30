<script setup lang="ts">
import styles from '../styles/PynPlanGrid.module.scss'

defineProps<{
  /** Marks the grid busy while plan cards show their loading state. */
  busy?: boolean
}>()
</script>

<template>
  <div :class="styles.grid" :aria-busy="busy || undefined"><slot /></div>
</template>

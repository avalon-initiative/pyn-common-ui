<script setup lang="ts">
import styles from '../styles/PynModeText.module.scss'
import type { Mode } from '../types/lock.types'

defineProps<{
  /** `shared` takes the available colour, `exclusive` the locked colour. */
  mode: Mode
}>()
</script>

<template>
  <span :class="styles[mode]" :data-mode="mode"><slot /></span>
</template>

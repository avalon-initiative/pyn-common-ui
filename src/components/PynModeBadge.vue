<script setup lang="ts">
import { computed } from 'vue'
import PynIcon from './PynIcon.vue'
import PynTooltip from './PynTooltip.vue'
import styles from '../styles/PynModeBadge.module.scss'
import { MODE_HINTS } from '../state/files.state'
import type { TreeMode } from '../types/tree.types'

const ICONS = { shared: 'merge', exclusive: 'user', mixed: 'columns' } as const

const props = defineProps<{ mode: TreeMode }>()
const hint = computed(() => MODE_HINTS[props.mode])
</script>

<template>
  <PynTooltip :text="hint">
    <span
      :class="[styles.badge, styles[mode]]"
      :data-mode="mode"
      role="img"
      :aria-label="hint"
      tabindex="0"
    >
      <PynIcon :name="ICONS[mode]" :class="styles.icon" />
    </span>
  </PynTooltip>
</template>

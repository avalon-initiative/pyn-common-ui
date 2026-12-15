<script setup lang="ts">
import styles from '../styles/PynFolded.module.scss'
import { useT } from '../state/i18n.state'

defineProps<{ count: number; label?: string }>()
const { t } = useT()
</script>

<template>
  <details v-if="count > 0" :class="styles.folded" data-folded>
    <summary :class="styles.summary">
      {{ t('folded.summary', { label: label ?? t('folded.label'), count }) }}
    </summary>
    <slot />
  </details>
</template>

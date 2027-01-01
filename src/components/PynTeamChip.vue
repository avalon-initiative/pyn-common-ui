<script setup lang="ts">
import PynIcon from './PynIcon.vue'
import styles from '../styles/PynTeamChip.module.scss'
import { useT } from '../state/i18n.state'

defineProps<{
  name: string
  href?: string
}>()
const { t } = useT()
</script>

<template>
  <component
    :is="href ? 'a' : 'span'"
    :href="href"
    :class="styles.chip"
    :title="t('teamChip.title', { name })"
    data-team
  >
    <PynIcon name="users" />
    <span :class="styles.hidden">{{ t('teamChip.prefix') }}</span>{{ ' '
    }}<span :class="styles.name">{{ name }}</span>
  </component>
</template>

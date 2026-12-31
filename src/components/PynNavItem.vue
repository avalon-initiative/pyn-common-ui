<script setup lang="ts">
import PynIcon from './PynIcon.vue'
import styles from '../styles/PynNavItem.module.scss'
import { useT } from '../state/i18n.state'
import { hasBadge } from '../state/nav.state'
import type { NavItem } from '../state/shell.state'

defineProps<{ item: NavItem; current?: boolean }>()
const emit = defineEmits<{ select: [id: string, event: MouseEvent] }>()
const { t } = useT()
</script>

<template>
  <component
    :is="item.href ? 'a' : 'span'"
    :href="item.href || undefined"
    :class="[styles.link, item.later && styles.later, !item.href && styles.inert]"
    :aria-current="current ? 'page' : undefined"
    @click="item.href && emit('select', item.id, $event)"
  >
    <PynIcon v-if="item.icon" :name="item.icon" :class="styles.icon" />
    <span :class="styles.label">{{ item.label }}</span>
    <template v-if="item.later">
      <span :class="styles.pill" aria-hidden="true" data-later>{{ t('nav.later') }}</span>
      <span :class="styles.hidden">{{ t('nav.comingLater') }}</span>
    </template>
    <template v-else-if="hasBadge(item)">
      <span :class="styles.pill" aria-hidden="true" data-count>{{ item.badge }}</span>
      <span :class="styles.hidden">{{
        item.badgeLabel ?? t('nav.count', { count: item.badge }, Number(item.badge) || 2)
      }}</span>
    </template>
  </component>
</template>

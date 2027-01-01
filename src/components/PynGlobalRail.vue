<script setup lang="ts">
import { computed } from 'vue'
import PynIcon from './PynIcon.vue'
import PynNavItem from './PynNavItem.vue'
import styles from '../styles/PynGlobalRail.module.scss'
import { useT } from '../state/i18n.state'
import type { NavItem } from '../state/shell.state'
import type { NavGroup } from '../types/shell.types'

const props = defineProps<{
  /** Destinations across the server; each needs an `icon`. */
  items: NavItem[]
  /** `id` of the destination the page is under. */
  current?: string
  /** The sidebar is collapsed: its items fold in under a divider and an expand button shows. */
  collapsed?: boolean
  /** The contextual sidebar's groups, folded in when `collapsed`. */
  sections?: NavGroup[]
  /** `id` of the open page among `sections`. */
  sectionCurrent?: string
  /** Accessible name of the folded sidebar, such as the repository name. */
  sectionsLabel?: string
}>()
const emit = defineEmits<{ expand: []; select: [id: string, event: MouseEvent] }>()

const { t } = useT()
const folded = computed(() =>
  props.collapsed
    ? (props.sections ?? []).flatMap((group) =>
        group.items
          .filter((item) => !item.later && item.href)
          // Counts belong to the open sidebar; folded icons stay plain.
          .map((item) => ({
            item: { ...item, badge: undefined },
            key: `${group.id}:${item.id}`,
          })),
      )
    : [],
)
</script>

<template>
  <div :class="styles.rail" data-flyout-edge>
    <nav :class="styles.part" :aria-label="t('nav.main')">
      <ul :class="styles.list">
        <PynNavItem
          v-for="item in items"
          :key="item.id"
          :item="item"
          :current="current"
          marks="true"
          rail
          @select="(id, e) => emit('select', id, e)"
        />
      </ul>
    </nav>
    <nav
      v-if="folded.length"
      :class="[styles.part, styles.folded]"
      :aria-label="sectionsLabel ?? t('nav.sections')"
      data-folded
    >
      <ul :class="styles.list">
        <PynNavItem
          v-for="{ item, key } in folded"
          :key="key"
          :item="item"
          :current="sectionCurrent"
          rail
          @select="(id, e) => emit('select', id, e)"
        />
      </ul>
    </nav>
    <button
      v-if="collapsed"
      type="button"
      :class="styles.expand"
      :aria-label="t('nav.expand')"
      :title="t('nav.expand')"
      data-expand
      @click="emit('expand')"
    >
      <PynIcon name="sidebar" />
    </button>
  </div>
</template>

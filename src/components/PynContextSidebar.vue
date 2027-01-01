<script setup lang="ts">
import { computed, reactive } from 'vue'
import PynIcon from './PynIcon.vue'
import PynNavItem from './PynNavItem.vue'
import styles from '../styles/PynContextSidebar.module.scss'
import { useT } from '../state/i18n.state'
import { filterNavItems } from '../state/nav.state'
import type { NavGroup } from '../types/shell.types'

const props = defineProps<{
  /** Name of the owner or repository the pages belong to. */
  title: string
  /** What it is: the owner of a repository, "Organization", "Settings". */
  subtitle?: string
  /** Picture in place of the initial. */
  avatarUrl?: string | null
  groups: NavGroup[]
  /** `id` of the open page. */
  current?: string
  /** A way back shown above the groups, for settings. */
  back?: { href: string; label?: string }
  /** Adds the "Collapse sidebar" button. */
  collapsible?: boolean
  /** Shows the same items as icons with an expand button; searchable lists are left out. */
  collapsed?: boolean
  /** Lists an item's children under it instead of popping them out, for the drawer. */
  inline?: boolean
}>()
const emit = defineEmits<{
  collapse: []
  expand: []
  select: [id: string, event: MouseEvent]
  back: [event: MouseEvent]
  search: [groupId: string, query: string]
}>()

const { t } = useT()
const queries = reactive<Record<string, string>>({})
function setQuery(group: string, query: string) {
  queries[group] = query
  emit('search', group, query)
}
const shown = computed(() =>
  props.groups
    .filter((group) => !(props.collapsed && group.searchable))
    .map((group) => ({
      group,
      query: queries[group.id] ?? '',
      items: group.searchable ? filterNavItems(group.items, queries[group.id] ?? '') : group.items,
    })),
)
</script>

<template>
  <nav :class="[styles.side, collapsed && styles.icons]" :aria-label="title" data-flyout-edge>
    <div :class="styles.head" :title="collapsed ? title : undefined">
      <span :class="styles.mark" aria-hidden="true">
        <img v-if="avatarUrl" :src="avatarUrl" alt="" :class="styles.image" />
        <template v-else>{{ title.charAt(0).toUpperCase() }}</template>
      </span>
      <span :class="styles.who">
        <span :class="styles.title" :title="title">{{ title }}</span>
        <span v-if="subtitle" :class="styles.sub" :title="subtitle">{{ subtitle }}</span>
      </span>
    </div>
    <a
      v-if="back"
      :href="back.href"
      :class="styles.back"
      :title="collapsed ? (back.label ?? t('nav.back')) : undefined"
      data-back
      @click="emit('back', $event)"
    >
      <PynIcon name="arrow-left" :class="styles.icon" />
      <span :class="styles.text">{{ back.label ?? t('nav.back') }}</span>
    </a>
    <section v-for="{ group, query, items } in shown" :key="group.id" :class="styles.group">
      <h2 v-if="group.heading" :class="styles.heading">{{ group.heading }}</h2>
      <slot
        v-if="group.searchable"
        name="search"
        :group="group"
        :query="query"
        :set-query="(q: string) => setQuery(group.id, q)"
      >
        <input
          type="search"
          :class="styles.search"
          :value="query"
          :placeholder="t('nav.search.placeholder')"
          :aria-label="t('nav.search.label')"
          @input="setQuery(group.id, ($event.target as HTMLInputElement).value)"
        />
      </slot>
      <ul v-if="items.length" :class="styles.list">
        <PynNavItem
          v-for="item in items"
          :key="item.id"
          :item="item"
          :current="current"
          :inline="inline && !collapsed"
          :rail="collapsed"
          @select="(id, e) => emit('select', id, e)"
        />
      </ul>
      <p v-else-if="query" :class="styles.empty">{{ t('nav.noMatches') }}</p>
    </section>
    <slot v-if="!collapsed" />
    <div v-if="collapsible || collapsed" :class="styles.foot">
      <!-- One button for both states, so keyboard focus stays on it. -->
      <button
        type="button"
        :class="styles.toggle"
        :title="collapsed ? t('nav.expand') : undefined"
        :data-collapse="collapsed ? undefined : ''"
        :data-expand="collapsed ? '' : undefined"
        @click="collapsed ? emit('expand') : emit('collapse')"
      >
        <PynIcon name="sidebar" />
        <span :class="styles.text">{{ collapsed ? t('nav.expand') : t('nav.collapse') }}</span>
      </button>
    </div>
  </nav>
</template>

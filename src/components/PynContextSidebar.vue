<script setup lang="ts">
import { computed, reactive } from 'vue'
import PynNavItem from './PynNavItem.vue'
import styles from '../styles/PynContextSidebar.module.scss'
import { useT } from '../state/i18n.state'
import { filterNavItems } from '../state/nav.state'
import type { NavItem } from '../state/shell.state'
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
  /** Icon links with counts above the collapse button; their ids share `current` and `select` with the groups. */
  pinned?: NavItem[]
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
    <!-- Scrolls on its own, so the foot covers nothing. -->
    <div :class="styles.body">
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
      <ul v-if="back" :class="styles.list">
        <PynNavItem
          :item="{
            id: 'back',
            label: back.label ?? t('nav.back'),
            href: back.href,
            icon: 'arrow-left',
          }"
          :rail="collapsed"
          data-back
          @select="(_, e) => emit('back', e)"
        />
      </ul>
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
    </div>
    <div v-if="pinned?.length || collapsible || collapsed" :class="styles.foot">
      <ul v-if="pinned?.length" :class="[styles.list, styles.pinned]" data-pinned>
        <PynNavItem
          v-for="item in pinned"
          :key="item.id"
          :item="item"
          :current="current"
          :above="!collapsed"
          rail
          zero
          @select="(id, e) => emit('select', id, e)"
        />
      </ul>
      <!-- One button for both states, so keyboard focus stays on it. -->
      <ul v-if="collapsible || collapsed" :class="styles.list">
        <PynNavItem
          :item="{
            id: 'toggle',
            label: collapsed ? t('nav.expand') : t('nav.collapse'),
            href: '',
            icon: 'sidebar',
          }"
          button
          :class="styles.toggle"
          :rail="collapsed"
          :data-collapse="collapsed ? undefined : ''"
          :data-expand="collapsed ? '' : undefined"
          @select="collapsed ? emit('expand') : emit('collapse')"
        />
      </ul>
    </div>
  </nav>
</template>

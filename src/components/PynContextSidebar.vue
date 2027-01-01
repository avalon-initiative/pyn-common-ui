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
  /** Lists an item's children under it instead of popping them out, for the drawer. */
  inline?: boolean
}>()
const emit = defineEmits<{
  collapse: []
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
  props.groups.map((group) => ({
    group,
    query: queries[group.id] ?? '',
    items: group.searchable ? filterNavItems(group.items, queries[group.id] ?? '') : group.items,
  })),
)
</script>

<template>
  <nav :class="styles.side" :aria-label="title" data-flyout-edge>
    <div :class="styles.head">
      <span :class="styles.mark" aria-hidden="true">
        <img v-if="avatarUrl" :src="avatarUrl" alt="" :class="styles.image" />
        <template v-else>{{ title.charAt(0).toUpperCase() }}</template>
      </span>
      <span :class="styles.who">
        <span :class="styles.title" :title="title">{{ title }}</span>
        <span v-if="subtitle" :class="styles.sub" :title="subtitle">{{ subtitle }}</span>
      </span>
    </div>
    <a v-if="back" :href="back.href" :class="styles.back" data-back @click="emit('back', $event)">
      <PynIcon name="arrow-left" :class="styles.icon" />{{ back.label ?? t('nav.back') }}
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
          :inline="inline"
          @select="(id, e) => emit('select', id, e)"
        />
      </ul>
      <p v-else-if="query" :class="styles.empty">{{ t('nav.noMatches') }}</p>
    </section>
    <slot />
    <div v-if="collapsible" :class="styles.foot">
      <button type="button" :class="styles.collapse" data-collapse @click="emit('collapse')">
        <PynIcon name="sidebar" />{{ t('nav.collapse') }}
      </button>
    </div>
  </nav>
</template>

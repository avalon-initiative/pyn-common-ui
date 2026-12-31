<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { computed } from 'vue'
import PynSettingsLayout from './PynSettingsLayout.vue'
import type { NavItem } from '../state/shell.state'

const props = withDefaults(
  defineProps<{
    items: Pick<NavItem, 'id' | 'label' | 'href'>[]
    current: string
    title?: string
    /** Leaves out the section list, for a host that shows the sections in its own sidebar. */
    hideNav?: boolean
  }>(),
  { title: 'Server Administration' },
)

const sections = computed(() => props.items.map((i) => ({ ...i })))
</script>

<template>
  <PynSettingsLayout
    :hide-nav="hideNav"
    :sections="sections"
    :current="current"
    :title="title"
    label="Server administration"
    variant="admin"
  >
    <template v-if="$slots.actions" #actions><slot name="actions" /></template>
    <slot />
  </PynSettingsLayout>
</template>

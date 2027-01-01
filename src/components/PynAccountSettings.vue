<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { computed } from 'vue'
import PynSettingsLayout from './PynSettingsLayout.vue'
import type { NavItem } from '../state/shell.state'

const props = defineProps<{
  items: Pick<NavItem, 'id' | 'label' | 'href'>[]
  current: string
  title?: string
  /** Leaves out the section list, for a host that shows the sections in its own sidebar. */
  hideNav?: boolean
}>()

const sections = computed(() => props.items.map((i) => ({ ...i })))
</script>

<template>
  <PynSettingsLayout
    :hide-nav="hideNav"
    :sections="sections"
    :current="current"
    :title="title"
    label="Account settings"
  >
    <slot />
  </PynSettingsLayout>
</template>

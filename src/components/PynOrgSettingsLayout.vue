<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import PynSettingsLayout from './PynSettingsLayout.vue'
import type { SettingsSection } from '../types/tabs.types'

defineProps<{
  sections: SettingsSection[]
  current: string
  title?: string
  /** Leaves out the section list, for a host that shows the sections in its own sidebar. */
  hideNav?: boolean
}>()
</script>

<template>
  <PynSettingsLayout
    :hide-nav="hideNav"
    :sections="sections"
    :current="current"
    :title="title"
    label="Organization settings"
  >
    <slot />
  </PynSettingsLayout>
</template>

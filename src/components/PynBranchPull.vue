<script setup lang="ts">
import PynPullStateChip from './PynPullStateChip.vue'
import styles from '../styles/PynBranchPull.module.scss'
import type { BranchListItem } from '../types/branch.types'

defineProps<{ pull: NonNullable<BranchListItem['pull']> }>()
</script>

<template>
  <span :class="styles.pull">
    <a v-if="pull.href" :href="pull.href" :class="styles.link">#{{ pull.number }}</a>
    <span v-else :class="styles.link">#{{ pull.number }}</span>
    <PynPullStateChip :state="pull.state" :draft="pull.draft" />
  </span>
</template>

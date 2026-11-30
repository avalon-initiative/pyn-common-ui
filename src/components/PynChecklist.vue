<script setup lang="ts">
import PynIcon from './PynIcon.vue'
import styles from '../styles/PynChecklist.module.scss'

defineProps<{ items: string[] }>()
</script>

<template>
  <ul :class="styles.list">
    <li v-for="item in items" :key="item" :class="styles.item">
      <PynIcon name="check" :class="styles.icon" />
      <span>{{ item }}</span>
    </li>
  </ul>
</template>

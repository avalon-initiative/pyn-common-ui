<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import styles from '../styles/PynVersionInfo.module.scss'

defineProps<{ webVersion: string; serverVersion?: string; mismatch: boolean }>()
const label = (v: string) => (v.startsWith('v') ? v : `v${v}`)
</script>

<template>
  <span>web {{ label(webVersion) }}</span>
  <span aria-hidden="true">·</span>
  <span>server {{ serverVersion ? label(serverVersion) : 'unknown' }}</span>
  <strong v-if="mismatch" role="status" :class="styles.flag">version mismatch</strong>
</template>

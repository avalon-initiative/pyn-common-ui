<script setup lang="ts">
// No <style> blocks and no non-trivial logic here: styles live in src/styles/,
// types in src/types/.
import styles from '../styles/PynButton.module.scss'
import type { PynButtonProps } from '../types/PynButton.types'

withDefaults(defineProps<PynButtonProps>(), {
  variant: 'primary',
  size: 'md',
  type: 'button',
})
</script>

<template>
  <a
    v-if="href && !disabled"
    :href="href"
    :class="[styles.pynButton, styles[variant], styles[size], block && styles.block]"
    >{{ label }}</a
  >
  <button
    v-else
    :type="type"
    :class="[styles.pynButton, styles[variant], styles[size], block && styles.block]"
    :disabled="disabled"
  >
    {{ label }}
  </button>
</template>

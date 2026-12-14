<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { computed } from 'vue'
import PynIcon from './PynIcon.vue'
import styles from '../styles/PynSupportAction.module.scss'
import type { SupportButton, SupportLink } from '../types/footer.types'

const props = defineProps<{
  supportLink?: SupportLink | null
  supportButton?: SupportButton | null
}>()
const emit = defineEmits<{ support: [] }>()

const buttonLabel = computed(() =>
  props.supportButton ? props.supportButton.label || 'Support PYN' : null,
)
const link = computed(() => {
  const link = props.supportLink
  if (!link || !/^https?:\/\//i.test(link.href)) return null
  return { href: link.href, label: link.label || 'Support PYN' }
})
</script>

<template>
  <button
    v-if="buttonLabel"
    type="button"
    :class="[styles.support, styles.button]"
    data-support-button
    @click="emit('support')"
  >
    <PynIcon name="heart" :class="styles.icon" />{{ buttonLabel }}
  </button>
  <a
    v-else-if="link"
    :class="styles.support"
    :href="link.href"
    target="_blank"
    rel="noopener"
    data-support-link
  >
    <PynIcon name="heart" :class="styles.icon" />{{ link.label }}
    <span :class="styles.newTab">(opens in a new tab)</span>
  </a>
</template>

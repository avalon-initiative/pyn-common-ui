<script setup lang="ts">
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
  props.supportButton ? props.supportButton.label || 'Support pyn' : null,
)
const link = computed(() => {
  const link = props.supportLink
  if (!link || !/^https?:\/\//i.test(link.href)) return null
  return { href: link.href, label: link.label || 'Support pyn' }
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

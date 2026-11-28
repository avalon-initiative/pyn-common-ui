<script setup lang="ts">
import { computed } from 'vue'
import PynIcon from './PynIcon.vue'
import styles from '../styles/PynVersionFooter.module.scss'
import { versionMismatch } from '../utils/version'
import type { SupportButton, SupportLink } from '../types/footer.types'

const props = defineProps<{
  webVersion: string
  serverVersion?: string
  webRevision?: string
  serverRevision?: string
  supportLink?: SupportLink | null
  /** Shows a button that emits `support`; wins over `supportLink`. */
  supportButton?: SupportButton | null
}>()
const emit = defineEmits<{ support: [] }>()

const supportLabel = computed(() =>
  props.supportButton ? props.supportButton.label || 'Support pyn' : null,
)
const support = computed(() => {
  const link = props.supportLink
  if (!link || !/^https?:\/\//i.test(link.href)) return null
  return { href: link.href, label: link.label || 'Support pyn' }
})
const label = (v: string) => (v.startsWith('v') ? v : `v${v}`)
const mismatch = computed(() => versionMismatch(props.webVersion, props.serverVersion ?? ''))
const title = computed(() =>
  [
    props.webRevision && `web ${props.webRevision}`,
    props.serverRevision && `server ${props.serverRevision}`,
  ]
    .filter(Boolean)
    .join(' · '),
)
</script>

<template>
  <footer
    :class="[styles.footer, mismatch && styles.mismatch]"
    :title="title || undefined"
    :data-mismatch="mismatch"
  >
    <button
      v-if="supportLabel"
      type="button"
      :class="[styles.support, styles.supportButton]"
      data-support-button
      @click="emit('support')"
    >
      <PynIcon name="heart" :class="styles.supportIcon" />{{ supportLabel }}
    </button>
    <a
      v-else-if="support"
      :class="styles.support"
      :href="support.href"
      target="_blank"
      rel="noopener"
      data-support-link
    >
      <PynIcon name="heart" :class="styles.supportIcon" />{{ support.label }}
      <span :class="styles.newTab">(opens in a new tab)</span>
    </a>
    <span>web {{ label(webVersion) }}</span>
    <span aria-hidden="true">·</span>
    <span>server {{ serverVersion ? label(serverVersion) : 'unknown' }}</span>
    <strong v-if="mismatch" role="status" :class="styles.flag">version mismatch</strong>
  </footer>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import PynSupportAction from './PynSupportAction.vue'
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
    <PynSupportAction
      :class="styles.support"
      :support-link="supportLink"
      :support-button="supportButton"
      @support="emit('support')"
    />
    <span>web {{ label(webVersion) }}</span>
    <span aria-hidden="true">·</span>
    <span>server {{ serverVersion ? label(serverVersion) : 'unknown' }}</span>
    <strong v-if="mismatch" role="status" :class="styles.flag">version mismatch</strong>
  </footer>
</template>

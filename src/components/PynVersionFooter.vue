<script setup lang="ts">
import PynSupportAction from './PynSupportAction.vue'
import styles from '../styles/PynVersionFooter.module.scss'
import PynVersionInfo from './PynVersionInfo.vue'
import { useVersionInfo } from '../state/version-info.state'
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

const { mismatch, title } = useVersionInfo(props)
</script>

<template>
  <footer
    :class="[styles.footer, mismatch && styles.mismatch]"
    :title="title"
    :data-mismatch="mismatch"
  >
    <PynSupportAction
      :class="styles.support"
      :support-link="supportLink"
      :support-button="supportButton"
      @support="emit('support')"
    />
    <PynVersionInfo
      :web-version="webVersion"
      :server-version="serverVersion"
      :mismatch="mismatch"
    />
  </footer>
</template>

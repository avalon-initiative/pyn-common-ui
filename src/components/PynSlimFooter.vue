<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { computed } from 'vue'
import PynSupportAction from './PynSupportAction.vue'
import PynVersionInfo from './PynVersionInfo.vue'
import styles from '../styles/PynSlimFooter.module.scss'
import type { SupportButton, SupportLink } from '../types/footer.types'
import type { SiteFooterLink } from '../types/public-page.types'
import { useVersionInfo } from '../state/version-info.state'

const props = withDefaults(
  defineProps<{
    copyright?: string
    copyrightHref?: string
    /** The Documentation link, left out without an address. */
    docsHref?: string
    /** The Contact link, left out without an address. */
    contactHref?: string
    /** Further links, after Documentation and Contact. */
    links?: SiteFooterLink[]
    supportLink?: SupportLink | null
    /** Shows a button that emits `support`; wins over `supportLink`. */
    supportButton?: SupportButton | null
    /** Shows the version line at the end of the bar, with a flag when the server's disagrees. */
    webVersion?: string
    serverVersion?: string
    /** Revisions are listed in the bar's tooltip. */
    webRevision?: string
    serverRevision?: string
  }>(),
  { copyright: '© Avalon Initiative', links: () => [] },
)
const emit = defineEmits<{ support: [] }>()

const items = computed(() => [
  ...(props.docsHref ? [{ label: 'Documentation', href: props.docsHref }] : []),
  ...(props.contactHref ? [{ label: 'Contact', href: props.contactHref }] : []),
  ...props.links,
])
const { mismatch, title } = useVersionInfo(props)
</script>

<template>
  <footer
    :class="[styles.footer, mismatch && styles.mismatch]"
    :title="title"
    :data-mismatch="webVersion ? mismatch : undefined"
    data-slim-footer
  >
    <span v-if="copyright" :class="styles.copyright">
      <a v-if="copyrightHref" :href="copyrightHref" :class="styles.link">{{ copyright }}</a>
      <template v-else>{{ copyright }}</template>
    </span>
    <nav v-if="items.length" aria-label="Footer">
      <ul :class="styles.links">
        <li v-for="link in items" :key="link.href + link.label">
          <a :href="link.href" :class="styles.link">{{ link.label }}</a>
        </li>
      </ul>
    </nav>
    <PynSupportAction
      :class="styles.support"
      :support-link="supportLink"
      :support-button="supportButton"
      @support="emit('support')"
    />
    <span v-if="webVersion" :class="styles.versions">
      <PynVersionInfo
        :web-version="webVersion"
        :server-version="serverVersion"
        :mismatch="mismatch"
      />
    </span>
  </footer>
</template>

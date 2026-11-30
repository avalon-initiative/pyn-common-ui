<script setup lang="ts">
import { useId } from 'vue'
import PynPage from './PynPage.vue'
import styles from '../styles/PynSiteFooter.module.scss'
import type { SiteFooterColumn } from '../types/public-page.types'

withDefaults(
  defineProps<{
    /** Brand text, linked to `brandHref` when given; the `brand` slot replaces it. */
    brand?: string
    brandHref?: string
    tagline?: string
    columns?: SiteFooterColumn[]
    copyright?: string
    /** Version line at the end of the bottom row. */
    versions?: string
  }>(),
  { columns: () => [] },
)
const id = useId()
</script>

<template>
  <footer :class="styles.footer" data-site-footer>
    <PynPage :class="styles.columns">
      <div v-if="brand || tagline || $slots.brand" :class="styles.brandColumn">
        <slot name="brand">
          <a v-if="brand && brandHref" :href="brandHref" :class="styles.brand">{{ brand }}</a>
          <span v-else-if="brand" :class="styles.brand">{{ brand }}</span>
        </slot>
        <p v-if="tagline" :class="styles.tagline">{{ tagline }}</p>
      </div>
      <nav
        v-for="(column, i) in columns"
        :key="column.title"
        :aria-labelledby="`${id}-${i}`"
        :class="styles.column"
      >
        <h2 :id="`${id}-${i}`" :class="styles.title">{{ column.title }}</h2>
        <ul :class="styles.links">
          <li v-for="link in column.links" :key="link.href + link.label">
            <a :href="link.href" :class="styles.link">{{ link.label }}</a>
          </li>
        </ul>
      </nav>
    </PynPage>
    <div v-if="copyright || versions || $slots.bottom" :class="styles.bottom">
      <PynPage :class="styles.bottomRow">
        <slot name="bottom">
          <span v-if="copyright">{{ copyright }}</span>
          <span v-if="versions">{{ versions }}</span>
        </slot>
      </PynPage>
    </div>
  </footer>
</template>
